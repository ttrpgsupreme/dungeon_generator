const names={
  windcrust:'wind crust',iceflower:'ice flower',icefloes:'ice floes',serac:'ice tower',lavaropes:'ropy lava',caldera:'lava pool',
  tidepool:'tide pool',hornhelm:'horned helm',talons:'claw marks',scales:'shed scales',silkbag:'silk bundle',spinner:'giant spider',
  stewpot:'stew pot',block:'chopping block',fishrack:'fish rack',scrying:'scrying orb',scalespan:'balance scales',shelfcap:'shelf fungus',
  inkpots:'ink pots',orecart:'ore cart',firepit:'fire pit',caps:'mushroom caps',alms:'alms bowl',pelt:'hide rug',standard:'banner',
  web:'spider web',silk:'silk strands',hoard:'treasure hoard',ribs:'rib cage',tongs:'forge tongs',offal:'scraps',retort:'glass retort'
};
export const itemName=id=>Object.hasOwn(names,id)?names[id]:id;
