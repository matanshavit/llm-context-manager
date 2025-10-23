import type { Story } from '@ladle/react';

export const Primary: Story = () => <button className="btn">Primary Button</button>;

export const Secondary: Story = () => <button className="btn-secondary">Secondary Button</button>;

const PlusIcon = () => <div className="i-lucide-plus w-4 h-4" />;

export const WithIcon: Story = () => {
  return (
    <button className="btn inline-flex items-center gap-2">
      <PlusIcon />
      Add Item
    </button>
  );
};
