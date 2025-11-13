import { createBarlowFont, createNunitoSansFont } from '#services/ReactPdfService';

import { useMount } from './useMount';

export const useDefinePDFFonts = () => {
  useMount(() => {
    createBarlowFont();
    createNunitoSansFont();
  });
};
