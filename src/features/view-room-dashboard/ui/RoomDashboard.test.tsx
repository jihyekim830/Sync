import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { RoomDashboard } from '@/features/view-room-dashboard';

describe('RoomDashboard', () => {
  it('참여자 목록과 퀴즈 랭킹을 보여야 한다', () => {
    render(<RoomDashboard />);

    expect(screen.getByRole('region', { name: '참여자 목록' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: '퀴즈 랭킹' })).toBeInTheDocument();
  });
});
