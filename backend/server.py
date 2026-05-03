import asyncio
import secrets
import smtplib
from contextlib import asynccontextmanager
from datetime import datetime, timezone, timedelta
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from pathlib import Path
from typing import List, Optional
import logging
import os
import uuid

import jwt
from dotenv import load_dotenv
from fastapi import FastAPI, APIRouter, HTTPException, Header
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ.get('JWT_SECRET', 'quicktill-dev-secret-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRE_DAYS = 30
OTP_EXPIRE_MINUTES = 5

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    client.close()


app = FastAPI(lifespan=lifespan)
app.add_middleware(
    CORSMiddleware, allow_credentials=True,
    allow_origins=["*"], allow_methods=["*"], allow_headers=["*"],
)
api_router = APIRouter(prefix="/api")


# ── JWT ──────────────────────────────────────────────────────────────────────

def create_token(user_id: str, email: str, role: str) -> str:
    payload = {
        'sub': user_id, 'email': email, 'role': role,
        'exp': datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRE_DAYS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_token(token: str) -> dict:
    return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])


async def current_user(authorization: str = Header(None)) -> dict:
    if not authorization or not authorization.startswith('Bearer '):
        raise HTTPException(status_code=401, detail='Giriş yapmanız gerekiyor')
    try:
        return decode_token(authorization.split(' ')[1])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail='Oturum süresi doldu')
    except Exception:
        raise HTTPException(status_code=401, detail='Geçersiz token')


async def current_user_optional(authorization: str = Header(None)) -> Optional[dict]:
    if not authorization or not authorization.startswith('Bearer '):
        return None
    try:
        return decode_token(authorization.split(' ')[1])
    except Exception:
        return None


async def require_admin(authorization: str = Header(None)) -> dict:
    user = await current_user(authorization)
    if user.get('role') != 'admin':
        raise HTTPException(status_code=403, detail='Yönetici yetkisi gerekli')
    return user


# ── Email ─────────────────────────────────────────────────────────────────────

async def send_otp_email(email: str, code: str) -> None:
    smtp_host = os.environ.get('SMTP_HOST', '')
    smtp_port = int(os.environ.get('SMTP_PORT', '587'))
    smtp_user = os.environ.get('SMTP_USER', '')
    smtp_password = os.environ.get('SMTP_PASSWORD', '')

    if not smtp_host or not smtp_user or not smtp_password:
        logger.info(f"[DEV] OTP for {email}: {code}")
        return

    msg = MIMEMultipart()
    msg['From'] = smtp_user
    msg['To'] = email
    msg['Subject'] = 'QuickTill - Giriş Kodunuz'
    body = (
        f"Merhaba,\n\nQuickTill giriş kodunuz: {code}\n\n"
        f"Bu kod {OTP_EXPIRE_MINUTES} dakika geçerlidir.\n\n"
        f"Eğer bu isteği siz yapmadıysanız bu e-postayı görmezden gelin."
    )
    msg.attach(MIMEText(body, 'plain', 'utf-8'))

    def _send():
        with smtplib.SMTP(smtp_host, smtp_port) as server:
            server.starttls()
            server.login(smtp_user, smtp_password)
            server.send_message(msg)

    await asyncio.to_thread(_send)


# ── Pydantic Models ───────────────────────────────────────────────────────────

class StatusCheck(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StatusCheckCreate(BaseModel):
    client_name: str

class SendOtpRequest(BaseModel):
    email: str

class VerifyOtpRequest(BaseModel):
    email: str
    code: str

class CreateRecipeRequest(BaseModel):
    title: str
    description: str
    ingredients: List[str]
    steps: List[str]

class AddCommentRequest(BaseModel):
    text: str

class CreateCampaignRequest(BaseModel):
    title: str
    description: str
    discountType: str
    discountValue: float
    targetType: str
    targetEmails: List[str] = []
    startDate: str
    endDate: str

class ToggleCampaignRequest(BaseModel):
    isActive: bool


# ── Auth Endpoints ────────────────────────────────────────────────────────────

@api_router.post('/auth/send-otp')
async def send_otp(body: SendOtpRequest):
    email = body.email.strip().lower()
    if not email or '@' not in email:
        raise HTTPException(status_code=400, detail='Geçerli bir e-posta girin')

    code = str(secrets.randbelow(900000) + 100000)
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=OTP_EXPIRE_MINUTES)

    await db.otps.delete_many({'email': email})
    await db.otps.insert_one({'email': email, 'code': code, 'expires_at': expires_at})

    try:
        await send_otp_email(email, code)
    except Exception as e:
        logger.error(f"Email send error: {e}")
        raise HTTPException(status_code=500, detail='E-posta gönderilemedi')

    return {'message': 'Kod gönderildi'}


@api_router.post('/auth/verify-otp')
async def verify_otp(body: VerifyOtpRequest):
    email = body.email.strip().lower()
    otp_record = await db.otps.find_one({'email': email})

    if not otp_record:
        raise HTTPException(status_code=400, detail='Kod bulunamadı. Tekrar gönderin.')

    expires = otp_record['expires_at']
    if expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    if datetime.now(timezone.utc) > expires:
        await db.otps.delete_one({'email': email})
        raise HTTPException(status_code=400, detail='Kodun süresi dolmuş. Tekrar gönderin.')

    if otp_record['code'] != body.code.strip():
        raise HTTPException(status_code=400, detail='Yanlış kod')

    await db.otps.delete_one({'email': email})

    user_doc = await db.users.find_one({'email': email})
    if not user_doc:
        user_count = await db.users.count_documents({})
        role = 'admin' if user_count == 0 else 'user'
        user_doc = {
            'id': str(uuid.uuid4()), 'email': email,
            'name': email.split('@')[0], 'role': role,
            'created_at': datetime.now(timezone.utc),
        }
        await db.users.insert_one(user_doc)
        logger.info(f"New user: {email} ({role})")

    token = create_token(user_doc['id'], user_doc['email'], user_doc['role'])
    return {
        'token': token,
        'user': {
            'id': user_doc['id'], 'email': user_doc['email'],
            'name': user_doc['name'], 'role': user_doc['role'],
        },
    }


@api_router.get('/auth/me')
async def get_me(authorization: str = Header(None)):
    payload = await current_user(authorization)
    user_doc = await db.users.find_one({'id': payload['sub']})
    if not user_doc:
        raise HTTPException(status_code=404, detail='Kullanıcı bulunamadı')
    return {
        'id': user_doc['id'], 'email': user_doc['email'],
        'name': user_doc['name'], 'role': user_doc['role'],
    }


# ── Recipe Endpoints ──────────────────────────────────────────────────────────

@api_router.get('/recipes')
async def list_recipes(authorization: str = Header(None)):
    recipes = await db.recipes.find().sort('createdAt', -1).to_list(100)
    result = []
    for r in recipes:
        count = await db.comments.count_documents({'recipeId': r['id']})
        result.append({
            'id': r['id'], 'title': r['title'], 'description': r['description'],
            'ingredients': r['ingredients'], 'steps': r['steps'],
            'authorId': r['authorId'], 'authorName': r['authorName'],
            'createdAt': r['createdAt'].isoformat() if hasattr(r['createdAt'], 'isoformat') else r['createdAt'],
            'commentCount': count,
        })
    return result


@api_router.get('/recipes/{recipe_id}')
async def get_recipe(recipe_id: str, authorization: str = Header(None)):
    r = await db.recipes.find_one({'id': recipe_id})
    if not r:
        raise HTTPException(status_code=404, detail='Tarif bulunamadı')
    count = await db.comments.count_documents({'recipeId': recipe_id})
    return {
        'id': r['id'], 'title': r['title'], 'description': r['description'],
        'ingredients': r['ingredients'], 'steps': r['steps'],
        'authorId': r['authorId'], 'authorName': r['authorName'],
        'createdAt': r['createdAt'].isoformat() if hasattr(r['createdAt'], 'isoformat') else r['createdAt'],
        'commentCount': count,
    }


@api_router.post('/recipes')
async def create_recipe(body: CreateRecipeRequest, authorization: str = Header(None)):
    user = await current_user(authorization)
    if not body.title.strip() or not body.description.strip():
        raise HTTPException(status_code=400, detail='Başlık ve açıklama gerekli')
    if not body.ingredients or not body.steps:
        raise HTTPException(status_code=400, detail='Malzeme ve adımlar gerekli')

    recipe = {
        'id': str(uuid.uuid4()), 'title': body.title.strip(),
        'description': body.description.strip(),
        'ingredients': [i.strip() for i in body.ingredients if i.strip()],
        'steps': [s.strip() for s in body.steps if s.strip()],
        'authorId': user['sub'], 'authorName': user.get('email', '').split('@')[0],
        'createdAt': datetime.now(timezone.utc),
    }
    await db.recipes.insert_one(recipe)
    return {**recipe, 'commentCount': 0, 'createdAt': recipe['createdAt'].isoformat()}


@api_router.delete('/recipes/{recipe_id}')
async def delete_recipe(recipe_id: str, authorization: str = Header(None)):
    user = await current_user(authorization)
    r = await db.recipes.find_one({'id': recipe_id})
    if not r:
        raise HTTPException(status_code=404, detail='Tarif bulunamadı')
    if user['role'] != 'admin' and r['authorId'] != user['sub']:
        raise HTTPException(status_code=403, detail='Bu tarifi silemezsiniz')
    await db.recipes.delete_one({'id': recipe_id})
    await db.comments.delete_many({'recipeId': recipe_id})
    return {'message': 'Silindi'}


# ── Comment Endpoints ─────────────────────────────────────────────────────────

@api_router.get('/recipes/{recipe_id}/comments')
async def list_comments(recipe_id: str):
    comments = await db.comments.find({'recipeId': recipe_id}).sort('createdAt', 1).to_list(500)
    return [{
        'id': c['id'], 'recipeId': c['recipeId'],
        'userId': c['userId'], 'userName': c['userName'],
        'text': c['text'],
        'createdAt': c['createdAt'].isoformat() if hasattr(c['createdAt'], 'isoformat') else c['createdAt'],
    } for c in comments]


@api_router.post('/recipes/{recipe_id}/comments')
async def add_comment(recipe_id: str, body: AddCommentRequest, authorization: str = Header(None)):
    user = await current_user(authorization)
    if not body.text.strip():
        raise HTTPException(status_code=400, detail='Yorum boş olamaz')
    if not await db.recipes.find_one({'id': recipe_id}):
        raise HTTPException(status_code=404, detail='Tarif bulunamadı')

    comment = {
        'id': str(uuid.uuid4()), 'recipeId': recipe_id,
        'userId': user['sub'], 'userName': user.get('email', '').split('@')[0],
        'text': body.text.strip(), 'createdAt': datetime.now(timezone.utc),
    }
    await db.comments.insert_one(comment)
    return {**comment, 'createdAt': comment['createdAt'].isoformat()}


# ── Campaign Endpoints ────────────────────────────────────────────────────────

def _format_campaign(c: dict) -> dict:
    return {
        'id': c['id'], 'title': c['title'], 'description': c['description'],
        'discountType': c['discountType'], 'discountValue': c['discountValue'],
        'targetType': c['targetType'], 'targetEmails': c.get('targetEmails', []),
        'startDate': c['startDate'].isoformat() if hasattr(c['startDate'], 'isoformat') else c['startDate'],
        'endDate': c['endDate'].isoformat() if hasattr(c['endDate'], 'isoformat') else c['endDate'],
        'isActive': c['isActive'],
        'createdAt': c['createdAt'].isoformat() if hasattr(c['createdAt'], 'isoformat') else c['createdAt'],
    }


@api_router.get('/campaigns')
async def list_my_campaigns(authorization: str = Header(None)):
    """Giriş yapan kullanıcıya uygun aktif kampanyaları döner."""
    user = await current_user(authorization)
    now = datetime.now(timezone.utc)

    campaigns = await db.campaigns.find({
        'isActive': True,
        '$or': [
            {'targetType': 'all'},
            {'targetType': 'specific', 'targetEmails': user['email']},
        ],
    }).sort('createdAt', -1).to_list(100)

    return [_format_campaign(c) for c in campaigns]


@api_router.get('/campaigns/all')
async def list_all_campaigns(authorization: str = Header(None)):
    """Admin: tüm kampanyaları listeler."""
    await require_admin(authorization)
    campaigns = await db.campaigns.find().sort('createdAt', -1).to_list(200)
    return [_format_campaign(c) for c in campaigns]


@api_router.post('/campaigns')
async def create_campaign(body: CreateCampaignRequest, authorization: str = Header(None)):
    await require_admin(authorization)

    campaign = {
        'id': str(uuid.uuid4()), 'title': body.title.strip(),
        'description': body.description.strip(),
        'discountType': body.discountType, 'discountValue': body.discountValue,
        'targetType': body.targetType,
        'targetEmails': [e.lower().strip() for e in body.targetEmails],
        'startDate': datetime.fromisoformat(body.startDate.replace('Z', '+00:00')),
        'endDate': datetime.fromisoformat(body.endDate.replace('Z', '+00:00')),
        'isActive': True, 'createdAt': datetime.now(timezone.utc),
    }
    await db.campaigns.insert_one(campaign)
    return _format_campaign(campaign)


@api_router.patch('/campaigns/{campaign_id}')
async def toggle_campaign(campaign_id: str, body: ToggleCampaignRequest, authorization: str = Header(None)):
    await require_admin(authorization)
    result = await db.campaigns.update_one({'id': campaign_id}, {'$set': {'isActive': body.isActive}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail='Kampanya bulunamadı')
    return {'message': 'Güncellendi'}


@api_router.delete('/campaigns/{campaign_id}')
async def delete_campaign(campaign_id: str, authorization: str = Header(None)):
    await require_admin(authorization)
    result = await db.campaigns.delete_one({'id': campaign_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail='Kampanya bulunamadı')
    return {'message': 'Silindi'}


# ── Status ────────────────────────────────────────────────────────────────────

@api_router.get('/')
async def root():
    return {'message': 'QuickTill API'}

@api_router.post('/status', response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_obj = StatusCheck(**input.dict())
    await db.status_checks.insert_one(status_obj.dict())
    return status_obj

@api_router.get('/status', response_model=List[StatusCheck])
async def get_status_checks():
    checks = await db.status_checks.find().to_list(1000)
    return [StatusCheck(**s) for s in checks]


app.include_router(api_router)
