// Messages shown (in random order) before pausing, meant to talk the user out of it.
// Each entry is a string, or a function that receives { nextPauseCount } and returns a string.
const PAUSE_WARNING_MESSAGES = [
    "本当に今、一時停止が必要ですか？",
    "ブロックしているのは、過去のあなたが「見たくない」と決めたものです。",
    "一時停止すると、キーワードに一致するページもすべて開けるようになります。",
    "5分だけ待ってみませんか？それでも必要なら、そのときに止めても遅くありません。",
    "このページを開く前に、何をしようとしていたか思い出してください。",
    "「ちょっとだけ」で本当に終わったことはありましたか？",
    "一時停止したあと、ちゃんと自分で元に戻せますか？",
    "ここで踏みとどまれば、あとの自分が楽になります。",
    "見たいものは、明日になっても見られます。",
    "深呼吸を一つしてから決めてください。",
    "今の気持ちは、10分後も同じでしょうか？",
    "キーワードを登録したときの理由を思い出してください。",
    "止めなくても目的を果たせる方法はありませんか？",
    "得られるのは一瞬の気晴らしかもしれません。それでも止めますか？",
    ({ nextPauseCount }) => `止めると、これで ${nextPauseCount} 回目の一時停止になります。`,
];

// Returns a function that yields messages in shuffled order without repeating
// until every message has been shown once.
function createPauseWarningPicker(context) {
    let bag = [];
    let last = null;
    return () => {
        if (bag.length === 0) {
            bag = [...PAUSE_WARNING_MESSAGES];
            for (let i = bag.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [bag[i], bag[j]] = [bag[j], bag[i]];
            }
            // Avoid showing the same message twice in a row across a reshuffle.
            if (bag.length > 1 && bag[bag.length - 1] === last) {
                [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
            }
        }
        last = bag.pop();
        return typeof last === "function" ? last(context) : last;
    };
}
