import { func, string } from 'prop-types';
import { cx } from 'class-variance-authority';

import Button from '#components/Button';

import { tabItemStyle } from './styles';

function TabItem({ id, label, selectedTab, setSelectedTab, tabClassName }) {
  const isSelected = selectedTab === id;
  return (
    <Button
      buttonClassName={cx(tabClassName, tabItemStyle({ selected: isSelected.toString() }))}
      onClick={() => setSelectedTab?.(id)}>
      <p className="text-neutral font-barlow text-lg font-bold uppercase text-neutral-700">{label}</p>
    </Button>
  );
}

TabItem.propTypes = {
  id: string,
  label: string,
  selectedTab: string,
  setSelectedTab: func,
  tabClassName: string
};

export default TabItem;
