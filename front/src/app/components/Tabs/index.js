import { arrayOf, string, shape } from 'prop-types';
import { cx } from 'class-variance-authority';

import TabItem from './components/TabItem';

function Tabs({ tabs, containerClassName, ...props }) {
  return (
    <div
      className={cx(
        'flex h-10 w-full flex-row justify-around border-b-2 border-solid border-neutral-300',
        containerClassName
      )}>
      {tabs.map(({ id, label }) => (
        <TabItem key={id} id={id} label={label} {...props} />
      ))}
    </div>
  );
}

Tabs.propTypes = {
  containerClassName: string,
  tabs: arrayOf(
    shape({
      id: string,
      label: string
    })
  )
};

export default Tabs;
