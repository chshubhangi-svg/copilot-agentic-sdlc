import * as requirements from './requirements.js';
import * as architecture from './architecture.js';
import * as designReview from './designReview.js';
import * as plan from './plan.js';
import * as codeGeneration from './codeGeneration.js';
import * as codeReview from './codeReview.js';
import * as testReport from './testReport.js';
import * as pr from './pr.js';

export const validators = {
  requirements: requirements.validate,
  architecture: architecture.validate,
  designReview: designReview.validate,
  plan: plan.validate,
  codeGeneration: codeGeneration.validate,
  codeReview: codeReview.validate,
  testReport: testReport.validate,
  pr: pr.validate,
};
