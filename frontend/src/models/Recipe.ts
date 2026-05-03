export interface Recipe {
  id: string;
  title: string;
  description: string;
  ingredients: string[];
  steps: string[];
  authorId: string;
  authorName: string;
  createdAt: string;
  commentCount: number;
}

export interface RecipeComment {
  id: string;
  recipeId: string;
  userId: string;
  userName: string;
  text: string;
  createdAt: string;
}
