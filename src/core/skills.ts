import skillsJson from '../data/skills.json';
import recipesJson from '../data/recipes.json';
import ingredientsJson from '../data/ingredients.json';

export interface Skill {
  id: string;
  line: string;
  name: string;
  desc: string;
  effect: string;
}

export interface Recipe {
  id: string;
  name: string;
  price: number;
  kind: string;
  inputs: { id: string; qty: number }[];
  locked?: boolean;
}

export interface Ingredient {
  id: string;
  name: string;
  price: number;
  season: string;
  source: string;
  shelfDays: number;
}

export const SKILLS: Skill[] = skillsJson;
export const RECIPES: Recipe[] = recipesJson;
export const INGREDIENTS: Ingredient[] = ingredientsJson;

export function findSkill(id: string): Skill | undefined {
  return SKILLS.find((skill) => skill.id === id);
}

export function skillLine(skill: Skill | undefined): string {
  return skill ? `${skill.line}·${skill.name}` : '无';
}

export function ingredientName(id: string): string {
  return INGREDIENTS.find((item) => item.id === id)?.name ?? id;
}
