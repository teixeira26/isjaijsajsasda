export const copyToClipboard = string => {
  const text = document.createElement('textarea');
  text.value = string;
  document.body.appendChild(text);
  text.select();
  document.execCommand('copy');
  document.body.removeChild(text);
};
