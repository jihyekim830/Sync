import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { Sheet } from '@/shared/ui/Sheet';

describe('Sheet component', () => {
  it('제목과 본문을 dialog 안에 렌더링해야 한다', () => {
    render(
      <Sheet open title="참여자 목록">
        <p>현재 접속 중인 참여자를 확인합니다.</p>
      </Sheet>,
    );

    expect(screen.getByRole('dialog', { name: '참여자 목록' })).toBeInTheDocument();
    expect(screen.getByText('현재 접속 중인 참여자를 확인합니다.')).toBeInTheDocument();
  });

  it('srDescription이 제공되면 sr-only 설명 영역에 반영되어야 하고, 없을 경우 타이틀 기반 fallback이 적용되어야 한다', () => {
    const { rerender } = render(
      <Sheet open title="커스텀 시트" srDescription="시각 장애인을 위한 특별한 설명">
        <p>본문</p>
      </Sheet>,
    );
    expect(screen.getByText('시각 장애인을 위한 특별한 설명')).toBeInTheDocument();

    rerender(
      <Sheet open title="기본 시트">
        <p>본문</p>
      </Sheet>,
    );
    expect(screen.getByText('기본 시트 작업을 진행하는 패널입니다.')).toBeInTheDocument();
  });

  it('footer prop이 제공되면 하단 영역에 렌더링해야 한다', () => {
    render(
      <Sheet open title="방 설정" footer={<button type="button">저장하기</button>}>
        <p>방 이름과 공개 상태를 변경합니다.</p>
      </Sheet>,
    );

    expect(screen.getByRole('button', { name: '저장하기' })).toBeInTheDocument();
  });

  it('기본적으로 헤더 우측에 닫기 버튼을 렌더링하고 클릭하면 닫아야 한다', () => {
    const handleOpenChange = vi.fn();

    render(
      <Sheet open onOpenChange={handleOpenChange} title="설정">
        <p>알림 설정을 변경합니다.</p>
      </Sheet>,
    );

    fireEvent.click(screen.getByRole('button', { name: '시트 닫기' }));

    expect(handleOpenChange).toHaveBeenCalledWith(false);
  });

  it('dangerouslyHideCloseButton이 true이면 닫기 버튼을 렌더링하지 않아야 한다', () => {
    render(
      <Sheet open title="진행 중" dangerouslyHideCloseButton>
        <p>잠시만 기다려 주세요.</p>
      </Sheet>,
    );

    expect(screen.queryByRole('button', { name: '시트 닫기' })).not.toBeInTheDocument();
  });
});
