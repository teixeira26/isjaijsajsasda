// src/MessageParser.js
class MessageParser {
  constructor(actionProvider) {
    this.actionProvider = actionProvider;
  }

  parse(message) {
    const msg = (message || '').trim();
    if (!msg) {
      return;
    }
    // si querés conservar el menu:
    if (['menu', 'menú', 'inicio'].includes(msg.toLowerCase())) {
      this.actionProvider.handleMenu();
      return;
    }
    this.actionProvider.sendToApi(msg);
  }
}
export default MessageParser;
