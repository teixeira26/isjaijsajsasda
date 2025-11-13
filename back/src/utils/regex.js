export const getMatchedString = (string, regex) => {
  const matched = string.match(regex);
  return matched?.[1];
};

export const getAllMatchedStrings = (string, regex, capturingGroup = 1) => {
  const matchedStrings = [...string.matchAll(regex)];
  return matchedStrings?.map(matchedString => matchedString[capturingGroup]);
};

export const stringMatchesRegex = (string, regex) => new RegExp(regex).test(string);
