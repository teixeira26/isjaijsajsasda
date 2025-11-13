import { func } from 'prop-types';

import { ReactComponent as Arrow } from '#assets/arrow-down.svg';
import Checkmark from '#components/Checkmark';
import Button from '#components/Button';
import DropDownList from '#components/DropDownList';
import IconButton from '#components/IconButton';
import { useDropDown } from '#hooks/useDropDown';

import { selectOptions, getButtons } from './utils';
import styles from './styles.module.scss';

function SelectRowsOptions({
  areAllSelected,
  areSomeSelected,
  unselectAll,
  selectAll,
  setFavourite,
  areAllFavourites
}) {
  const { isOpen, handleOpen, dropDownRef } = useDropDown();
  const isSelected = areAllSelected();
  const someSelected = areSomeSelected();

  const buttons = getButtons({ setFavourite, areAllFavourites: areAllFavourites() });

  const handleOnClick = () => (!isSelected && !someSelected ? selectAll() : unselectAll());

  const handleOnClickOption = action => () => {
    action();
    handleOpen();
  };

  return (
    <div className={styles.container}>
      <div className={styles.innerContainer}>
        <Button onClick={handleOnClick}>
          <Checkmark
            isSelected={isSelected}
            someSelected={someSelected}
            checkboxClassName={styles.checkBox}
          />
        </Button>
        <Arrow className={styles.arrow} onClick={handleOpen} />
        {isOpen && (
          <DropDownList
            containerRef={dropDownRef}
            options={selectOptions({
              selectAll: handleOnClickOption(selectAll),
              unselectAll: handleOnClickOption(unselectAll)
            })}
            containerClassName={styles.optionsListContainer}
          />
        )}
      </div>
      {buttons.map(({ id, label, Icon, ...props }) => (
        <IconButton key={id} className={styles.iconButton} label={label} {...props}>
          <Icon />
        </IconButton>
      ))}
    </div>
  );
}

SelectRowsOptions.propTypes = {
  areAllFavourites: func,
  areAllSelected: func,
  areSomeSelected: func,
  selectAll: func,
  setFavourite: func,
  unselectAll: func
};

export default SelectRowsOptions;
