import { expect, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import Home from '@/app/index';

test('o ecrã principal mostra a localidade', async () => {
  await render(<Home />);
  expect(screen.getByText('Lisboa')).toBeTruthy();
});
