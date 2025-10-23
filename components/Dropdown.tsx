import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';

import IconLucideChevronDown from '~icons/lucide/chevron-down';
import IconLucideEdit from '~icons/lucide/edit';
import IconLucideTrash from '~icons/lucide/trash';

export function Dropdown() {
  return (
    <Menu as="div" className="relative inline-block text-left">
      <MenuButton className="btn inline-flex items-center gap-2">
        Options
        <IconLucideChevronDown className="w-4 h-4" />
      </MenuButton>

      <MenuItems className="absolute left-0 mt-2 w-56 origin-top-left rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none z-50">
        <div className="p-1">
          <MenuItem>
            {({ focus }) => (
              <button
                className={`${
                  focus ? 'bg-blue-500 text-white' : 'text-gray-900'
                } group flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm`}
              >
                <IconLucideEdit className="w-4 h-4" />
                Edit
              </button>
            )}
          </MenuItem>
          <MenuItem>
            {({ focus }) => (
              <button
                className={`${
                  focus ? 'bg-blue-500 text-white' : 'text-gray-900'
                } group flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm`}
              >
                <IconLucideTrash className="w-4 h-4" />
                Delete
              </button>
            )}
          </MenuItem>
        </div>
      </MenuItems>
    </Menu>
  );
}
