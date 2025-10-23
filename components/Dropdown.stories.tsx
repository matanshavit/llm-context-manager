import type { Story } from '@ladle/react';

import { Dropdown } from './Dropdown';

export const Default: Story = () => <Dropdown />;

export const WithWrapper: Story = () => (
  <div className="p-8 bg-gray-100">
    <Dropdown />
  </div>
);

WithWrapper.meta = {
  description: 'Dropdown with background for visibility',
};
