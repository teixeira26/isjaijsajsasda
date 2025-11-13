import { useDispatch } from 'react-redux';

import { transformRoleFields } from '#models/user';
import { isEmptyElement } from '#utils/array';
import authActions from '#redux/Auth/actions';

export const useFavouriteCases = (ids = [], currentFavoriteCases, setCurrentFavouriteCases) => {
  const dispatch = useDispatch();

  const areAllFavourites = () => !isEmptyElement(ids) && ids.every(id => currentFavoriteCases.includes(id));

  const addFavourites = () => [...new Set([...currentFavoriteCases, ...ids])];

  const removeFavourites = () => currentFavoriteCases.filter(caseId => !ids.includes(caseId));

  const setCases = () => (areAllFavourites() ? removeFavourites() : addFavourites());

  const setFavourite = () => {
    dispatch(
      authActions.updateUser({
        user: transformRoleFields({ favoriteCases: setCases() }),
        shouldRedirect: false
      })
    );
    setCurrentFavouriteCases(setCases());
  };

  return {
    areAllFavourites,
    setFavourite
  };
};
