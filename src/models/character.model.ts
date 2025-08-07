/**
 * Partly corresponds to `character` collection in KWSH
 */

import mongoose from 'mongoose';

/**
 * Intentionally not assigned
 * to separate "database" types (Mongoose model types can be inferred from schema)
 * from "public" types (e.g. used in API responses, UI fetches)
 */
export type CharacterType = {
  character_id: string;
  name: string;
  scenario_numbers: number[];
  avatar?: string;
};

const CharacterSchema = new mongoose.Schema(
  {
    character_id: { type: String, required: true },
    name: { type: String, required: true },
    scenario_numbers: [Number],
    avatar: String
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

const Character = mongoose.model('character', CharacterSchema);

export default Character;
