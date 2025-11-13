import LocalStorage from '#services/LocalStorageService';

const mensajes = {
  welcome: 'Hola, ¿En qué puedo ayudarte hoy?',
  error: 'Ocurrió un error hablando con la API.',
  menu: 'Volver al menu principal'
};

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080';

// helper para timeout con fetch
const fetchWithTimeout = (url, opts = {}, ms = 30000) => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), ms);
  const finalOpts = { ...opts, signal: controller.signal };
  return fetch(url, finalOpts).finally(() => clearTimeout(id));
};

class ActionProvider {
  /* eslint-disable max-params */
  constructor(createChatBotMessage, setStateFunc, createClientMessage, stateRef, createCustomMessage) {
    this.createChatBotMessage = createChatBotMessage;
    this.setState = setStateFunc;
    this.createClientMessage = createClientMessage;
    this.stateRef = stateRef;
    this.createCustomMessage = createCustomMessage;

    this.inFlight = null;
    this.loadingMessageId = null;
  }
  /* eslint-enable max-params */

  updateChatbotState(message) {
    this.setState(prevState => ({
      ...prevState,
      messages: [...prevState.messages, message]
    }));
  }

  displayLoadingMessage() {
    const loadingMessage = this.createChatBotMessage('', {
      widget: 'loadingMessage',
      loading: true,
      withAvatar: true,
      delay: 0
    });
    this.loadingMessageId = loadingMessage.id;
    this.updateChatbotState(loadingMessage);
    return loadingMessage.id;
  }

  removeLoadingMessage(targetId) {
    const idToRemove = targetId || this.loadingMessageId;
    if (!idToRemove) {
      return;
    }
    this.setState(prevState => {
      const filtered = prevState.messages.filter(m => m.id !== idToRemove);
      return { ...prevState, messages: filtered };
    });
    if (!targetId || targetId === this.loadingMessageId) {
      this.loadingMessageId = null;
    }
  }

  echoUser = text => {
    if (!text) {
      return;
    }
    try {
      const userMsg = this.createClientMessage ? this.createClientMessage(text) : null;
      if (userMsg) {
        this.updateChatbotState(userMsg);
      }
    } catch {
      /* no-op */
    }
  };

  // eslint-disable-next-line class-methods-use-this
  buildHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    const tm = LocalStorage.getTokenManager?.();
    const token = tm?.token;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  }

  // eslint-disable-next-line complexity
  pushServerResponseToUI(server) {
    const out = [];

    const isString = typeof server === 'string';
    const text = isString ? server : server?.text ?? server?.response ?? server?.message;

    const link = isString
      ? null
      : server?.link || server?.url || server?.file_url || server?.download_url || server?.data?.link;

    const filename = isString
      ? 'archivo'
      : server?.filename || server?.file_name || server?.name || 'archivo';

    const suggestions = isString ? [] : Array.isArray(server?.suggestions) ? server.suggestions : [];

    if (typeof text === 'string' && text.trim()) {
      out.push(this.createChatBotMessage(text, { withAvatar: true }));
    }

    const hasLink = typeof link === 'string' && /^https?:\/\//i.test(link);
    if (hasLink) {
      out.push(
        this.createChatBotMessage('', {
          withAvatar: true,
          widget: 'fileLink',
          payload: { href: link, filename }
        })
      );
    }

    if (suggestions.length) {
      out.push(
        this.createChatBotMessage('Sugerencias:', {
          withAvatar: true,
          widget: 'recordsOptions',
          payload: { options: suggestions }
        })
      );
    }

    if (!out.length) {
      out.push(this.createChatBotMessage('Listo ✅', { withAvatar: true }));
    }

    this.setState(prev => ({ ...prev, messages: [...prev.messages, ...out] }));
  }

  // eslint-disable-next-line complexity
  sendToApi = async message => {
    const localLoadingId = this.displayLoadingMessage();
    const ticket = Symbol('req');
    this.inFlight = ticket;

    try {
      const resp = await fetchWithTimeout(
        `${API_URL}chat`,
        {
          method: 'POST',
          headers: this.buildHeaders(),
          body: JSON.stringify({ message })
        },
        30000
      );

      let data = {};
      const contentType = resp.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        data = await resp.json();
      } else {
        // intenta parsear texto plano
        const t = await resp.text();
        data = { response: t };
      }

      if (!resp.ok) {
        const errMsg =
          data?.message || `HTTP ${resp.status}: ${typeof data === 'string' ? data : JSON.stringify(data)}`;
        throw new Error(errMsg);
      }

      // normaliza payload del controller: { response, link, ... } o { text, ... }
      const server = data?.response ?? data;

      if (this.inFlight !== ticket) {
        return;
      }

      this.pushServerResponseToUI(server);
    } catch (err) {
      const msg = err?.message || mensajes.error;
      if (this.inFlight === ticket) {
        this.updateChatbotState(this.createChatBotMessage(`⚠️ ${msg}`, { withAvatar: true }));
      }
    } finally {
      if (this.inFlight === ticket) {
        this.removeLoadingMessage(localLoadingId);
      }
    }
  };

  handleMenu = () => {
    const botMessage = this.createChatBotMessage(mensajes.menu, {
      withAvatar: true,
      loading: false,
      widget: 'welcomeOptions'
    });
    this.updateChatbotState(botMessage);
  };

  handleUnknown = () => {
    this.updateChatbotState(
      this.createChatBotMessage('No entendí. Escribe tu consulta en lenguaje natural o usa el menú.', {
        withAvatar: true,
        widget: 'welcomeOptions'
      })
    );
  };
}

export default ActionProvider;
