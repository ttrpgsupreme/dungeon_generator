import {ring} from './wild-icons.js';
// Outer contours, interior joinery and filled recesses in the symbol atlas.
const board='M-14 -11H14V11H-14Z',rim=ring(0,0,13);
export const furnitureIcons={
  sideboard:[board,'M-13 -5H13M-13 5H13M-5 -5V10M5 -5V10M-11 -9H6',ring(-9,1,1.3)+ring(0,1,1.3)+ring(9,1,1.3)],
  wardrobe:['M-14 -12H14V10H11V13H7V10H-7V13H-11V10H-14Z','M0 -11V10M-11 -9H-3V7H-11ZM3 -9H11V7H3Z','M-4 -2H-2V2H-4ZM2 -2H4V2H2Z'],
  writingtable:['M-14 -11H14V12H8V8H-8V12H-14Z','M-14 -5H14M-7 -11V-5M7 -11V-5M-10 5H9M-4 -8H3','M-13 8H-9V11H-13ZM9 8H13V11H9Z'],
  roundtable:[rim,ring(0,0,10)+'M-8 -6H8M-10 0H10M-8 6H8M-3 0V6M4 -6V0',ring(0,0,1.5)],
  nightstand:['M-11 -12H11V12H-11Z','M-8 -9H8V5H-8ZM-10 8H10',ring(0,9,1.2)],
  sofa:['M-14 -7Q-14 -12 -8 -12H8Q14 -12 14 -7V9Q14 13 9 11L7 8H-7L-10 11Q-14 13 -14 9Z','M-9 10V-5H9V10M-9 7H9M0 -5V7M-12 -6H12M-9 -10L-5 -6M9 -10L5 -6',ring(-5,1,1)+ring(5,1,1)],
  armchair:['M-12 -7Q-10 -14 0 -14T12 -7L14 9Q13 14 8 11L6 8H-6L-8 11Q-13 14 -14 9Z','M-9 9L-8 -5Q0 -8 8 -5L9 9M-8 6H8M-11 -3L-9 -7M11 -3L9 -7',ring(0,0,1.6)],
  canopybed:['M-12 -14H12V14H-12Z','M-9 -11H9V-4H-9ZM-11 -2H11M-8 2V10H8V2M-10 0L-6 3M10 0L6 3',[-10,10].flatMap(x=>[-12,12].map(y=>ring(x,y,2))).join('')],
  divan:['M-13 -10Q-15 -10 -15 -6V7Q-15 11 -10 11H10Q15 11 15 7V-6Q15 -10 10 -10Z','M-10 -9V10M10 -9V10M-8 -6Q0 -8 8 -6V7H-8Z','M-13 -6H-11V7H-13ZM11 -6H13V7H11Z'],
  displaycase:[board,'M-11 -8H11V8H-11ZM-4 -8V8M4 -8V8M-10 1L-6 -4M-3 4L3 -3M6 5L10 0',ring(-8,4,1.2)+ring(0,-4,1.2)+ring(8,-5,1.2)],
  lecternstand:['M-12 -11H12V9H4V13H-4V9H-12Z','M0 -8V7M-10 -7Q-4 -10 0 -7Q5 -10 10 -7V6Q4 3 0 7Q-5 3 -10 6Z','M-8 -4H-3V-2H-8ZM3 -4H8V-2H3Z'],
  partition:['M-14 -9L-5 -4L5 -9L14 -4V5L5 0L-5 5L-14 0Z','M-5 -4V5M5 -9V0M-12 -5L-7 -2M-3 -1L3 -4M7 -5L12 -2','M-14 0H-11V3H-14ZM11 5H14V8H11Z'],
  cupboard:[board,'M-12 -8H12V8H-12ZM-11 -2H11M-11 3H11M-5 -8V-2M5 -8V-2','M-7 5H-3V7H-7ZM3 5H7V7H3Z'],
  washstand:[board,ring(-3,0,8)+ring(-3,0,5)+'M7 -8H11V8H7Z',ring(-3,0,1.4)],
  butcherblock:[board,'M-12 -9H12V9H-12ZM-10 -6L-2 3M-6 -6L-9 1M1 -6L8 4M6 -6L-4 6','M-13 -10H-10V-7H-13ZM10 7H13V10H10Z'],
  bookcart:['M-12 -10H12V10H-12Z','M-10 -8V8M-7 -8L-4 8M-2 -8V8M3 -8V8M8 -8V8','M-9 -13H-3V-11H-9ZM4 11H10V13H4Z'],
  plate:[rim,ring(0,0,9)+'M-5 6Q-9 2 -6 -3',ring(0,0,1)],
  goblet:[ring(0,0,10),ring(0,0,7)+'M-5 3Q-1 7 4 4',ring(0,0,4)],
  mug:[ring(-3,0,10)+'M6 -5Q17 -6 13 2Q12 6 6 5',ring(-3,0,7),ring(-3,0,4)],
  folio:['M-14 -9Q-6 -13 0 -9Q6 -13 14 -9V11Q6 7 0 11Q-6 7 -14 11Z','M0 -9V10M-11 -6H-3M4 -6H11M-11 -2H-3M4 -2H11M-11 2H-5M4 2H10','M2 -9H5V6L3 4L2 6Z'],
  letter:['M-13 -9H13V9H-13Z','M-12 -8L0 2L12 -8M-12 8L-3 0M12 8L3 0',ring(0,1,3)],
  bottle:[ring(0,1,10)+'M-3 -8V-14H3V-8',ring(0,0,5)+'M-7 2Q-6 8 0 8',ring(0,0,2)],
  taper:[ring(0,2,11),ring(0,2,7)+ring(0,2,3),'M0 2Q-6 -4 2 -12Q7 -3 0 2Z'],
  pie:[rim,ring(0,0,10)+'M-9 -5L5 9M-5 -9L9 5M-9 5L5 -9M-5 9L9 -5',ring(0,0,2)],
  fruitbowl:[rim,ring(-5,-3,5)+ring(5,-3,5)+ring(0,5,5),ring(-5,-3,1)+ring(5,-3,1)+ring(0,5,1)],
  inkpot:[ring(0,3,9)+'M2 -3Q3 -15 14 -14Q14 -5 2 -3',ring(0,3,6)+'M0 3L10 -10',ring(0,3,3)]
};

