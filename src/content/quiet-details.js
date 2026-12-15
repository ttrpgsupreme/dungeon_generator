import {landmarks} from './settlement.js';
import {rng} from '../core/random.js';
import {pasts} from './site-pasts.js';

const traces={
  faith:['A thumb has polished one small patch smooth.','Spots of beeswax hold a few strands of undyed wool.','The worn edges smell faintly of rosemary oil.'],
  war:['A heel has worn a crescent where someone stood watch.','Two sets of boot marks overlap where the watch changed.','A little roll of spare bootlaces is tied with red thread.'],
  wild:['Fine guard hairs cling to a rough edge.','A beetle has carried off most of a shed skin.','A warm hollow in the dust fits a small curled body.','A scatter of feathers is sorted by the draught, smallest first.'],
  deep:['Mineral drops have built a ridge as thin as an eggshell.','A tiny patch of lichen grows only on the sheltered side.','A thread of moving air keeps one strip free of dust.'],
  craft:['A scrap of leather has been folded into a kneeling pad.','A neat line of nicks records the end of each shift.','Someone has saved the short ends of several lengths of cord.'],
  water:['A raised line of silt marks last season’s high water.','A tiny shell is caught in a twist of dry grass.','The smell of wet clay grows stronger close to the ground.'],
  dead:['An old offering of dried flowers has crumbled into fine yellow dust.','A single black ribbon has faded to grey on one side.','Small beads of hardened wax still carry the scent of cedar.'],
  trade:['A short length of packing twine has been carefully untied for reuse.','Flour caught in a seam has turned hard as plaster.','A worn copper has been flattened into a washer.']
};
const furnishings=[
  [/bed|cot|bunk/i,['The pillow has been restuffed with scraps of two different blankets.','The bottom hem is weighted with smooth pebbles to keep out draughts.']],
  [/desk|writingtable|lectern/i,['A pen has worn a shallow groove along the left edge.','The blotting scraps are covered in practice signatures.']],
  [/table|counter|banquet/i,['A folded scrap of leather keeps one leg level.','Several overlapping cup rings have darkened the grain.']],
  [/barrel|vat|cask/i,['A pale band shows where the old hoop used to sit.','The seal has been patched with a different colour of wax.']],
  [/forge|anvil|workbench/i,['Even the smallest scraps have been swept into a tidy pile.','A worn leather apron has been mended with copper wire.']],
  [/altar|pew|shrine/i,['A folded square of felt marks a favourite place to kneel.','The faint smell of lavender survives in a twist of linen.']]
];
export function quietDetail(d,r){
  if(landmarks[r.purpose])return;
  const random=rng(d.seed+'/traces/'+r.id+'/'+r.revision);
  if(r.extraFeatures?.length||r.wonder||random()<.18)return;
  const match=furnishings.find(([pattern])=>r.assets.some(a=>pattern.test(a.type)));
  const pool=traces[pasts[d.settings.theme].family];
  const alternatives=[
    'A trail of fine dust ends at a clean oval where something usually rests.',
    'A tiny tuft of wool is caught in a crack just above the ground.',
    'The high spots have worn smooth, but grit still fills every hollow.',
    'A thin rind of candle grease holds the impression of a thumb.',
    'A flat pebble has been rubbed smooth on one side only.',
    'The air is still enough that a single strand of cobweb hangs straight down.',
    'A dark patch marks where a wet bundle rested long enough to dry.'
  ];
  const options=[...random.shuffle(match?.[1]??[]),...random.shuffle(pool),...random.shuffle(alternatives)];
  const used=new Set(d.rooms.filter(other=>other!==r&&other.level===r.level).map(other=>other.discovery));
  const fresh=options.find(detail=>!used.has(detail));
  if(fresh)r.discovery=fresh;
}
