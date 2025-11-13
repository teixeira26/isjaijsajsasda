import { arrayOf, func, string, shape } from 'prop-types';
import { useFieldArray } from 'react-hook-form';

import StaticForm from '../StaticForm';
import styles from '../../styles.module.scss';

import { ReactComponent as Add } from '#assets/add-2.svg';
import { useMount } from '#hooks/useMount';
import { isEmptyElement } from '#utils/array';

import { inputsNamesMapper } from './utils';

function DinamicForm({ name, components, addFieldsLabel, control, ...formProps }) {
  const { fields, append } = useFieldArray({ control, name });

  useMount(() => {
    if (isEmptyElement(fields)) {
      append();
    }
  });

  return (
    <>
      {fields.map((item, index) => (
        <StaticForm
          key={item.id}
          components={inputsNamesMapper(name, index, components)}
          control={control}
          {...formProps}
        />
      ))}
      <div className={styles.addFieldsButton} onClick={() => append()}>
        <p>{addFieldsLabel}</p>
        <Add />
      </div>
    </>
  );
}

DinamicForm.propTypes = {
  addFieldsLabel: string,
  components: arrayOf(shape({})),
  control: func,
  name: string
};

DinamicForm.defaultProps = {
  components: []
};

export default DinamicForm;
