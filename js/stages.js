// The whole road. Stages with `lessons` are ready; `plan` lists the topics still to be written.
import { numbers } from './numbers.js';

export const STAGES = [
  { id: 'numbers', name: 'Numbers', about: 'Everything later is built from this.', lessons: numbers },
  { id: 'algebra', name: 'Algebra', about: 'Working with numbers you do not know yet.', plan: ['Letters for numbers', 'Tidying up expressions', 'Brackets', 'Equations as a balance', 'Equations with fractions', 'Rearranging formulas', 'Inequalities', 'Two unknowns', 'Factoring', 'Quadratic equations'] },
  { id: 'functions', name: 'Functions', about: 'Rules you can see as a curve.', plan: ['Coordinates and graphs', 'Straight lines', 'What a function is', 'Shifting and stretching curves', 'Parabolas', 'Exponential growth', 'Logarithms', 'Undoing a function'] },
  { id: 'trig', name: 'Trigonometry', about: 'Angles, circles and waves.', plan: ['Angles and radians', 'Pythagoras', 'Sine, cosine, tangent', 'The unit circle', 'From circle to wave', 'Finding the angle back', 'Useful identities'] },
  { id: 'stats', name: 'Statistics', about: 'Chance, and reading data.', plan: ['Averages', 'Spread', 'Reading charts', 'Probability', 'Counting possibilities', 'If this, then that', 'Distributions', 'The bell curve', 'Correlation'] },
  { id: 'calculus', name: 'Calculus', about: 'How fast things change, and how they add up.', plan: ['Limits', 'Slope at a point', 'Derivative rules', 'The chain rule', 'Highest and lowest points', 'Area under a curve', 'Integrals', 'Why the two belong together', 'Differential equations', 'Taylor series'] },
  { id: 'space', name: '3D and games', about: 'Moving, turning and lighting things in space.', plan: ['Vectors', 'Length and direction', 'Dot product', 'Cross product', 'Blending and easing', 'Matrices', 'Rotations', 'From one space to another', 'Quaternions', 'Motion and springs'] },
  { id: 'audio', name: 'Audio', about: 'What sound is made of.', plan: ['Decibels', 'Frequency and pitch', 'Sine waves and phase', 'Adding waves', 'Sampling', 'Complex numbers', 'Euler’s formula', 'Fourier', 'Convolution', 'Filters'] }
];
