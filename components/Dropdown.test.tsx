import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import { Dropdown } from './Dropdown';

describe('Dropdown', () => {
  it('should render button', () => {
    render(<Dropdown />);
    expect(screen.getByText('Options')).toBeDefined();
  });
});
