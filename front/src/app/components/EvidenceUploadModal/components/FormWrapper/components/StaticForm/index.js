import { arrayOf, shape, string } from 'prop-types';

import FormInput from '../FormInput';

function StaticForm({ containerClassName, components, ...formProps }) {
  return (
    <div className={containerClassName}>
      {components.map(
        ({ key, hide, ...inputProps }) => !hide && <FormInput key={key} {...inputProps} {...formProps} />
      )}
    </div>
  );
}

StaticForm.propTypes = {
  components: arrayOf(shape({})),
  containerClassName: string
};

StaticForm.defaultProps = {
  components: []
};

export default StaticForm;
