const source = 'https://static.tzlev.ovh/apps/learn-games/wordys-game/';
const pictures = new Set(
  (
    'chocolate ice_cream cake cookie snack pretzel bamba apple banana orange pear peach grapes ' +
    'watermelon cucumber tomato pepper carrot onion potato bread omelet cheese schnitzel rice ' +
    'pasta soup water juice milk choco tea dad mom grandpa grandma uncle aunt baby boy girl ' +
    'friend_m ball'
  ).split(' ')
);

/** קבצים ציבוריים של המשחק, ללא מידע על תלמיד. לא לכל מילה יש תמונה. */
export function defaultMedia(id: string): { image?: string; audio: string } {
  return {
    ...(pictures.has(id) && { image: source + 'cards/' + id + '.png' }),
    audio: source + 'audio/' + id + '.wav?v=danit-2'
  };
}
