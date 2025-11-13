// src/ChatbotConfig.js
import { createChatBotMessage } from 'react-chatbot-kit';

import LoadingDots from './Components/LoadingDots';
import CustomHeader from './Components/CustomHeader';
import { CustomBotMessage, CustomUserMessage } from './Components/CustomMessage';
import WelcomeOptions from './Components/WelcomeOptions';
import RecordsOptions from './Components/RecordsOptions';
import PendingCasesNext1 from './Components/PendingCasesNext1';
import PendingCasesNext2 from './Components/PendingCasesNext2';
import FileNewsNext from './Components/FileNewsNext';
import FileLink from './Components/FileLink';

const botName = 'MiChatBot';

// ⬇️ NUEVO: permitimos inyectar userId / accessToken al crear el config
const createConfig = (userName = 'Usuario', { userId = null, accessToken = null } = {}) => ({
  botName,
  initialMessages: [
    createChatBotMessage(`Hola ${userName}, ¿en qué puedo ayudarte hoy?`, {
      withAvatar: true,
      widget: 'welcomeOptions'
    })
  ],

  // ⬇️ NUEVO: el ActionProvider puede leer esto con stateRef.state.userId / stateRef.state.auth.accessToken
  state: {
    userId,
    auth: { accessToken }
  },

  customComponents: {
    header: props => <CustomHeader {...props} />,
    botChatMessage: props => <CustomBotMessage {...props} />,
    userChatMessage: props => <CustomUserMessage {...props} />
  },

  widgets: [
    { widgetName: 'loadingMessage', widgetFunc: props => <LoadingDots {...props} /> },
    { widgetName: 'welcomeOptions', widgetFunc: props => <WelcomeOptions {...props} /> },
    { widgetName: 'recordsOptions', widgetFunc: props => <RecordsOptions {...props} /> },
    { widgetName: 'pendingCasesNext1', widgetFunc: props => <PendingCasesNext1 {...props} /> },
    { widgetName: 'pendingCasesNext2', widgetFunc: props => <PendingCasesNext2 {...props} /> },
    { widgetName: 'fileNewsNext', widgetFunc: props => <FileNewsNext {...props} /> },
    { widgetName: 'fileLink', widgetFunc: props => <FileLink {...props} /> }
  ],

  customStyles: {
    botMessageBox: { backgroundColor: '#376B7E' },
    chatButton: { backgroundColor: '#5ccc9d' }
  }
});

export default createConfig;
