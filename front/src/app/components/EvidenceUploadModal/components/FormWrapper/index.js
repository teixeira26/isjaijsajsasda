import { shape, arrayOf, func } from 'prop-types';

import styles from './styles.module.scss';
import DinamicForm from './components/DinamicForm';
import StaticForm from './components/StaticForm';

function FormWrapper({ inputComponents, children, handleSubmit, ...formProps }) {
  return (
    <form onSubmit={handleSubmit}>
      <div className={styles.formContainer}>
        {inputComponents.map(
          ({ key, title, description, isDinamic, containerClassName = styles.inputsContainer, ...props }) => {
            const Form = isDinamic ? DinamicForm : StaticForm;
            return (
              <div key={key} className={styles.container}>
                <div>
                  {title && <p className={styles.formTitle}>{title}</p>}
                  {description && <p className={styles.formDescription}>{description}</p>}
                </div>
                <Form containerClassName={containerClassName} {...props} {...formProps} />
              </div>
            );
          }
        )}
      </div>
      {children}
    </form>
  );
}

FormWrapper.propTypes = {
  defaultValues: shape({}),
  handleSubmit: func,
  inputComponents: arrayOf(shape({})),
  onSubmit: func
};

FormWrapper.defaultProps = {
  inputComponents: [],
  onSubmit: () => null
};

export default FormWrapper;
