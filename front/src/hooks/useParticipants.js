import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { getCapitalizePartName } from '#models/evidence';

export const useParticipants = () => {
  const { importParticipants } = useSelector(state => state.cases);

  const participants = useMemo(() => {
    const participantsWithParentRow = importParticipants?.filter(participant => !participant.parentRow);
    return participantsWithParentRow?.map(({ name, id, type }) => ({
      label: getCapitalizePartName({ part: { name, type } }),
      value: id
    }));
  }, [importParticipants]);

  return participants;
};
