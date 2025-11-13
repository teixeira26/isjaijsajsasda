import { elementType, func, shape, string } from 'prop-types';

import Input from '#components/BasicInput';
import OptionsContainer from '#components/OptionsContainer';
import SlideDown from '#components/SlideDown';
import { useDropDown } from '#hooks/useDropDown';
import { omitKeys } from '#utils/object';

import { PROPS_TO_OMIT } from './constants';
import styles from './styles.module.scss';

function InputWithOptions({
  value,
  setValue,
  OptionsComponent,
  optionsLabel,
  optionsProps,
  optionsTitle,
  Icon,
  innerContainerClassName,
  inputValueMapper,
  ...props
}) {
  const { dropDownRef, handleOpen, isOpen } = useDropDown();
  const mappedValue = value && inputValueMapper(value);
  const inputProps = omitKeys(props, PROPS_TO_OMIT);
  return (
    <div className={styles.container}>
      <Input value={mappedValue} Icon={<Icon onClick={handleOpen} />} disabled {...inputProps} />
      {isOpen && (
        <OptionsContainer
          title={optionsTitle}
          optionsRef={dropDownRef}
          optionsInnerContainer={styles.innerContainer}
          onClose={handleOpen}>
          <SlideDown label={optionsLabel} innerContainerClassName={innerContainerClassName}>
            <OptionsComponent value={value} setValue={setValue} {...optionsProps} />
          </SlideDown>
        </OptionsContainer>
      )}
    </div>
  );
}

InputWithOptions.propTypes = {
  OptionsComponent: elementType.isRequired,
  Icon: elementType,
  innerContainerClassName: string,
  inputValueMapper: func,
  optionsLabel: string,
  optionsProps: shape({}),
  optionsTitle: string,
  setValue: func,
  value: string
};

InputWithOptions.defaultProps = {
  inputValueMapper: value => value
};

export default InputWithOptions;
