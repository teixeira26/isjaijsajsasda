import { arrayOf, bool, node, shape, string } from 'prop-types';
import React, { Fragment } from 'react';
import cn from 'classnames';

function ComponentsList({
  containerClassName,
  childrenContainerClassName,
  childrens,
  component: Component,
  noContainer = false
}) {
  const ContainerComponent = noContainer ? Fragment : 'div';
  return (
    <ContainerComponent className={containerClassName}>
      {childrens.map(
        ({ key, children, showCondition = true, className, Component: SpecificComponent, ...props }) => {
          const ComponentToRender = SpecificComponent || Component;
          return (
            showCondition && (
              <ComponentToRender key={key} className={cn(childrenContainerClassName, className)} {...props}>
                {children}
              </ComponentToRender>
            )
          );
        }
      )}
    </ContainerComponent>
  );
}

ComponentsList.propTypes = {
  childrenContainerClassName: string,
  childrens: arrayOf(shape({})),
  component: node,
  containerClassName: string,
  noContainer: bool
};

export default ComponentsList;
