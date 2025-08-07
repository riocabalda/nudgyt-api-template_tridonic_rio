import express from 'express';
import characterController from '../../controllers/admin/character.controller';
import uploaderService from '../../services/uploader.service';
import characterValidation from '../../validations/admin/character.validation';

const characterFileUploader = uploaderService.createUploader({
  fileTypes: [
    {
      destination: 'public/images/',
      fieldName: 'image',
      allowedTypes: ['image/jpeg', 'image/png', 'image/jpg'],
      maxCount: 1
    },
    {
      destination: 'public/audios/',
      fieldName: 'audio',
      allowedTypes: ['audio/mpeg', 'audio/mp3'],
      maxCount: 1
    }
  ]
});

const router = express.Router();

router.get('/', characterController.getCharacters);

router.get(
  '/scenario',
  characterValidation.getScenarioCharacters,
  characterController.getScenarioCharacters
);

router.post(
  '/',
  characterFileUploader.multi(),
  characterValidation.createCharacter,
  characterController.createCharacter
);

router.patch(
  '/',
  characterFileUploader.multi(),
  characterValidation.editCharacter,
  characterController.editCharacter
);

router.delete(
  '/',
  characterValidation.deleteCharacter,
  characterController.deleteCharacter
);

export default router;
