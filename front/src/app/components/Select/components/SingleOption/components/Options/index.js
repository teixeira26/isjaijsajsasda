import { arrayOf, func, instanceOf, oneOfType, shape, string, node } from 'prop-types';
import cn from 'classnames';

import { optionPropTypes } from '#propTypes/option';

import OptionLabel from './components/OptionLabel';

function Options({
  optionsContainerClassName,
  dropDownRef,
  filteredOptions,
  handleSelectOption,
  selectedValue,
  OptionComponent = OptionLabel,
  optionClassName,
  ...props
}) {
  return (
    <div
      className={cn(
        'absolute left-0 top-full -z-10 max-h-75 w-full overflow-hidden overflow-y-auto rounded-b-md bg-white shadow-[0_1.5px_0_#117F8D,1.5px_0_0_#117F8D,-1.5px_0_0_#117F8D]',
        optionsContainerClassName
      )}
      ref={dropDownRef}>
      {filteredOptions.map(({ key, label: optionLabel, value: optionValue, className, ...optionProps }) => {
        const isSelected = selectedValue?.label === optionLabel;
        return (
          <OptionComponent
            key={key || optionLabel}
            label={optionLabel}
            value={optionValue}
            isSelected={isSelected}
            handleSelect={handleSelectOption}
            className={className || optionClassName}
            {...optionProps}
            {...props}
          />
        );
      })}
    </div>
  );
}

Options.propTypes = {
  dropDownRef: oneOfType([func, shape({ current: instanceOf(Element) })]),
  filteredOptions: arrayOf(optionPropTypes),
  handleSelectOption: func,
  optionClassName: string,
  OptionComponent: node,
  optionsContainerClassName: string,
  selectedValue: optionPropTypes
};

export default Options;
