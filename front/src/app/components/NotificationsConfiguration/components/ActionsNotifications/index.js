import { arrayOf, shape, string } from 'prop-types';
import cn from 'classnames';
import { useDispatch } from 'react-redux';
import { isEven } from '@Zerf-dev/utils';

import { mapUpdatedValues } from '../../mappers';
import SectionTitle from '../SectionTitle';

import FormCheckboxGroup from '#components/FormChecboxGroup';
import FormCheckInput from '#components/FormCheckInput';
import { optionPropTypes } from '#propTypes/option';
import AuthActions from '#redux/Auth/actions';

import styles from './styles.module.scss';
import ActionsToggleSwitch from './components/ActionsToggleSwitch';

function ActionsNotifications({ name, checkboxName, toggleName, categories, ...formProps }) {
  const dispatch = useDispatch();
  const updateValues = () =>
    dispatch(AuthActions.updateUser({ user: mapUpdatedValues(formProps), shouldRedirect: false }));
  return categories.map(({ name: categoryName, title, description, options }, index) => (
    <div
      key={name}
      className={cn(styles.container, {
        [styles.border]: isEven(index)
      })}>
      <FormCheckInput
        name={`${name}.${categoryName}.${toggleName}`}
        CustomCheckInput={props => <ActionsToggleSwitch onChange={updateValues} {...props} />}
        {...formProps}
      />
      <SectionTitle
        title={title}
        description={description}
        descriptionClassName={styles.description}
        containerClassName={styles.sectionTitleContainer}
      />
      <FormCheckboxGroup
        onChange={updateValues}
        name={`${name}.${categoryName}.${checkboxName}`}
        options={options}
        containerClassName={styles.checkboxGroupContainer}
        {...formProps}
      />
    </div>
  ));
}

ActionsNotifications.propTypes = {
  categories: arrayOf(
    shape({
      name: string,
      title: string,
      description: string,
      options: arrayOf(optionPropTypes)
    })
  ),
  checkboxName: string,
  name: string,
  toggleName: string
};

ActionsNotifications.defaultProps = {
  categories: []
};

export default ActionsNotifications;
