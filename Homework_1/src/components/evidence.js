export function filterEvidence(items, tag, stage) {
  return items.filter(item => (!tag || item.playerTags?.includes(tag)) && (!stage || item.stage === stage));
}
