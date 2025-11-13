import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { isPublic } from '#models/publicSearch';
import { useModal } from '#hooks/useModal';
import { areEqualObjects, reverseObjectOrder } from '#utils/object';
import { MODALS } from '#redux/Modal/constants';
import legalCaseActions from '#redux/LegalCases/actions';
import { CLOSING_ANIMATION_TIME } from '#constants/animations';
import { CASE_SEARCH_RESULTS, SEARCH_CASE_EVENT } from '#constants/legalCases';
import { useSortValues } from '#components/Table/hooks';
import { usePusher } from '#hooks/usePusher';

import { PJN_JURISDICTION_VALUES } from './components/JurisdictionSelect/constants';

export const usePublicFileImport = ({ setSelectedFile, getFiles, headValues }) => {
  const dispatch = useDispatch();
  const { closeModal } = useModal(MODALS.ADD_PUBLIC_FILE);
  const currentUser = useSelector(state => state.auth.currentUser);
  const [submitData, setSubmitData] = useState({});
  const [legalCase, setLegalCase] = useState({});
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [loadingAdd, setLoadingAdd] = useState(false);
  const [status, setStatus] = useState(CASE_SEARCH_RESULTS.HIDDEN);
  const { columnOrdering } = useSortValues(headValues);
  const { pusher } = usePusher();
  const pusherChannel = `user-${currentUser?.id}`;

  const handleSubmit = data => {
    setSubmitData(data);
    setLoadingSearch(true);
    dispatch(legalCaseActions.searchPublicCase(data));
  };

  const handleCloseModal = () => {
    setTimeout(() => {
      setSubmitData({});
      setLoadingSearch(false);
      setLoadingAdd(false);
      setLegalCase({});
      setStatus(CASE_SEARCH_RESULTS.HIDDEN);
    }, CLOSING_ANIMATION_TIME);
  };

  const handleGetAndSelectFiles = id => () => {
    getFiles(
      {
        sortQuery: reverseObjectOrder(columnOrdering)
      },
      () => {
        setLoadingAdd(false);
        handleCloseModal();
        closeModal();
        setSelectedFile(id);
      }
    );
  };

  const onClick = id => () => {
    console.log('🔧 [FRONTEND] onClick called with id:', id);
    console.log('🔧 [FRONTEND] legalCase:', legalCase);
    console.log('🔧 [FRONTEND] submitData:', submitData);
    console.log('🔧 [FRONTEND] status:', status);
    console.log('🔧 [FRONTEND] isPublic(status):', isPublic(status));

    setLoadingAdd(true);
    console.log('🔧 [FRONTEND] setLoadingAdd(true) called');
    if (isPublic(status)) {
      // Si el ID es null, necesitamos enviar los datos del expediente al backend
      const jurisdictionIndex = parseInt(submitData.jurisdiction);
      const jurisdictionCode = PJN_JURISDICTION_VALUES[jurisdictionIndex]?.split(' - ')[0];

      const expedienteData =
        id === null
          ? {
              expediente: `${submitData.number}/${submitData.year}`,
              jurisdiccion: jurisdictionCode,
              cover: legalCase?.cover,
              status: legalCase?.status
            }
          : {};

      console.log('🔧 Debug jurisdiction:', {
        'submitData.jurisdiction': submitData.jurisdiction,
        jurisdictionIndex,
        'PJN_JURISDICTION_VALUES[index]': PJN_JURISDICTION_VALUES[jurisdictionIndex],
        jurisdictionCode
      });

      console.log('🔧 [FRONTEND] Final expedienteData:', expedienteData);
      // Usar el ID real del legalCase si existe, sino usar el ID del parámetro
      const realId = legalCase?.id || id;
      console.log('🔧 [FRONTEND] Using realId for selection:', realId);
      console.log('🔧 [FRONTEND] About to dispatch addPublicCase with id:', id || 'null');
      dispatch(legalCaseActions.addPublicCase(id || 'null', expedienteData, handleGetAndSelectFiles(realId)));
      console.log('🔧 [FRONTEND] addPublicCase dispatched');
    } else {
      handleGetAndSelectFiles(id)();
    }
  };

  useEffect(() => {
    if (currentUser) {
      console.log('🔧 FRONTEND DEBUG:');
      console.log('🔧 currentUser.id:', currentUser?.id);
      console.log('🔧 pusherChannel (frontend listening):', pusherChannel);
      console.log('🔧 SEARCH_CASE_EVENT:', SEARCH_CASE_EVENT);
      console.log('🔧 Backend sent to channel: user-68ac5d98b3358f779d668f44');
      console.log('🔧 Channels match?', pusherChannel === 'user-68ac5d98b3358f779d668f44');
      console.log('🔧 submitData:', submitData);
      pusher.unsubscribe(pusherChannel);
      const channel = pusher.subscribe(pusherChannel);
      console.log('🔧 Successfully subscribed to channel:', pusherChannel);

      channel.bind(SEARCH_CASE_EVENT, ({ pjnFile, searchValue, resultStatus }) => {
        console.log('🔧 ✅ FRONTEND RECEIVED EVENT!');
        console.log('🔧 Received data:', { pjnFile, searchValue, resultStatus });
        console.log('🔧 submitData for comparison:', submitData);
        // Si submitData está vacío, aceptar cualquier evento (es la respuesta actual)
        const isEmptySubmitData = Object.keys(submitData).length === 0;
        const isMatch =
          isEmptySubmitData ||
          areEqualObjects(searchValue, submitData) ||
          (typeof searchValue === 'string' &&
            searchValue === `${submitData.jurisdiction} ${submitData.number}/${submitData.year}`);

        console.log('🔧 submitData empty?', isEmptySubmitData);
        console.log('🔧 areEqualObjects result:', isMatch);
        console.log('🔧 About to call setLoadingSearch(false)');

        setLoadingSearch(false);
        console.log('🔧 setLoadingSearch(false) called');

        if (isMatch) {
          console.log('🔧 ✅ Match found! Updating UI with received data');
          console.log('🔧 About to call setLegalCase with:', pjnFile);
          setLegalCase(pjnFile);
          console.log('🔧 About to call setStatus with:', resultStatus);
          setStatus(resultStatus);
          console.log('🔧 ✅ UI state updated successfully');
        } else {
          console.log('🔧 ❌ Search values do not match, ignoring event');
          console.log('🔧 Expected format: jurisdiction number/year');
        }
      });

      // Escuchar cuando se agrega exitosamente un expediente público
      channel.bind('public-file-added', ({ fileId, message }) => {
        console.log('🔧 ✅ PUBLIC FILE ADDED EVENT!', { fileId, message });
        console.log('🔧 Refreshing table after file added...');

        // Refrescar la tabla y seleccionar el expediente
        getFiles(
          {
            sortQuery: reverseObjectOrder(columnOrdering)
          },
          () => {
            console.log('🔧 Table refreshed, selecting file:', fileId);
            setSelectedFile(fileId);
            setLoadingAdd(false);
            handleCloseModal();
            closeModal();
          }
        );
      });
    }
  }, [currentUser]);
  // Remover submitData de las dependencias

  // Debug: Log current state values
  console.log('🔧 HOOK RETURN - Current state:', {
    loadingSearch,
    status,
    'legalCase.id': legalCase?.id,
    'submitData keys': Object.keys(submitData)
  });

  return {
    legalCase,
    loadingSearch,
    loadingAdd,
    handleSubmit,
    onClick,
    handleCloseModal,
    status
  };
};
