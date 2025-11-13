import cn from 'classnames';
import { arrayOf, func, shape, string, node } from 'prop-types';

import { isLastItemArray } from '#utils/array';

import Item from './components/Item';
import styles from './styles.module.scss';

function DropDownList({ options = [], containerRef, containerClassName }) {
  return (
    <div className={cn(styles.container, containerClassName)} ref={containerRef}>
      {options.map(({ id, ...props }, index) => (
        <Item key={id} {...props} isLastItem={isLastItemArray(options, index)} />
      ))}
    </div>
  );
}

DropDownList.propTypes = {
  containerClassName: string,
  containerRef: func,
  options: arrayOf(
    shape({
      id: string,
      label: string,
      onClick: func,
      Icon: node
    })
  )
};

export default DropDownList;
