import mongoose, { Document, Schema } from 'mongoose';

export interface IRecipeIngredient {
  inventoryItemId: mongoose.Types.ObjectId;
  ingredientName: string;
  quantityRequired: number;
  unit: string;
}

export interface IRecipe extends Document {
  menuItemId: mongoose.Types.ObjectId;
  menuItemName: string;
  ingredients: IRecipeIngredient[];
  prepNotes?: string;
}

const recipeSchema = new Schema<IRecipe>(
  {
    menuItemId: { type: Schema.Types.ObjectId, ref: 'MenuItem', required: true, unique: true },
    menuItemName: { type: String, required: true },
    ingredients: [
      {
        inventoryItemId: { type: Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
        ingredientName: { type: String, required: true },
        quantityRequired: { type: Number, required: true, min: 0 },
        unit: { type: String, required: true },
      },
    ],
    prepNotes: { type: String },
  },
  { timestamps: true }
);

export const Recipe = mongoose.model<IRecipe>('Recipe', recipeSchema);
