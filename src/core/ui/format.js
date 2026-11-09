const HEX_GROUP_SIZE = 4;

/** "cbf748d636bd..." → "cbf7 48d6 36bd ..." (해시·지문을 사람이 비교하기 쉽게) */
export function groupHex(hex) {
  return String(hex).match(new RegExp(`.{1,${HEX_GROUP_SIZE}}`, 'g'))?.join(' ') ?? '';
}

export function formatEpoch(seconds) {
  return new Date(seconds * 1000).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });
}

export function formatIso(iso) {
  return new Date(iso).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });
}
