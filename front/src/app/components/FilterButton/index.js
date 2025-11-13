import i18next from 'i18next';
import { arrayOf, func, oneOf } from 'prop-types';
import { useMemo } from 'react';

import StyledButton from '../StyledButton';
import { BUTTON_INTENTS } from '../StyledButton/constants';

import { ReactComponent as Filter } from '#assets/filter.svg';
import OptionsContainer from '#components/OptionsContainer';
import { useDropDown } from '#hooks/useDropDown';
import { checkbox, filterComponent, filterValues } from '#propTypes/filters';
import { defaultFunction } from '#utils/functions';
import { isEmptyElement } from '#utils/array';

import styles from './styles.module.scss';
import FilterBadges from './components/FilterBadges';
import { optionsMapper } from './utils';
import FilterGroup from './components/FilterGroup';

function FilterButton({
  filters,
  values,
  addValue,
  removeValue,
  isChecked,
  getValue,
  filterFiles,
  onSelect
}) {
  const { isOpen, dropDownRef, handleOpen } = useDropDown();

  const applyFilter = () => {
    handleOpen();
    filterFiles();
  };

  const mappedOptions = useMemo(() => optionsMapper(values), [values]);

  return (
    <div className={styles.container}>
      <StyledButton
        intent={BUTTON_INTENTS.SECONDARY}
        className="!w-[116px] gap-2 bg-transparent"
        Icon={Filter}
        onClick={handleOpen}
        iconClassName={styles.icon}>
        {i18next.t('Buttons:filters')}
      </StyledButton>
      {isOpen && (
        <OptionsContainer
          title={i18next.t('Buttons:filters')}
          optionsRef={dropDownRef}
          onClose={handleOpen}
          optionsInnerContainer={styles.optionsInnerContainer}>
          <div className={styles.scrollableContainer}>
            <FilterGroup
              filters={filters}
              values={values}
              addValue={addValue}
              removeValue={removeValue}
              isChecked={isChecked}
              getValue={getValue}
              onSelect={onSelect}
            />
            {!isEmptyElement(mappedOptions) && (
              <FilterBadges options={mappedOptions} removeValue={removeValue} />
            )}
          </div>
          <StyledButton className="!w-[90%] min-w-[176px] self-center" onClick={applyFilter}>
            {i18next.t('Buttons:applyFilters')}
          </StyledButton>
        </OptionsContainer>
      )}
    </div>
  );
}

FilterButton.propTypes = {
  addValue: func,
  filterFiles: func,
  filters: arrayOf(oneOf([filterComponent, checkbox])),
  getValue: func,
  isChecked: func,
  removeValue: func,
  values: filterValues,
  onSelect: func
};

FilterButton.defaultProps = {
  addValue: defaultFunction,
  filterFiles: defaultFunction,
  filters: [],
  getValue: defaultFunction,
  isChecked: defaultFunction,
  onSelect: defaultFunction,
  removeValue: defaultFunction,
  values: {}
};

export default FilterButton;
