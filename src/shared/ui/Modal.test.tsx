import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { Modal } from '@/shared/ui/Modal';

describe('Modal component', () => {
  it('제목과 본문을 dialog 안에 렌더링해야 한다', () => {
    render(
      <Modal open title="방 만들기">
        <p>초대 코드는 방 생성 후 공유할 수 있습니다.</p>
      </Modal>,
    );

    expect(screen.getByRole('dialog', { name: '방 만들기' })).toBeInTheDocument();
    expect(screen.getByText('초대 코드는 방 생성 후 공유할 수 있습니다.')).toBeInTheDocument();
  });

  it('ariaLabel이 제공되면 sr-only 설명 영역에 반영되어야 하고, 없을 경우 타이틀 기반 fallback이 적용되어야 한다', () => {
    const { rerender } = render(
      <Modal open title="커스텀 모달" ariaLabel="시각 장애인을 위한 특별한 설명">
        <p>본문</p>
      </Modal>,
    );

    expect(screen.getByText('시각 장애인을 위한 특별한 설명')).toBeInTheDocument();
    rerender(
      <Modal open title="기본 모달">
        <p>본문</p>
      </Modal>,
    );
    expect(screen.getByText('기본 모달 작업을 진행하는 창입니다.')).toBeInTheDocument();
  });

  it('footer prop이 제공되면 하단 영역에 렌더링해야 한다', () => {
    render(
      <Modal open title="퀴즈 삭제" footer={<button type="button">삭제하기</button>}>
        <p>삭제된 퀴즈는 복구할 수 없습니다.</p>
      </Modal>,
    );

    expect(screen.getByRole('button', { name: '삭제하기' })).toBeInTheDocument();
  });

  it('showCloseButton이 true이면 헤더 우측에 닫기 버튼을 렌더링해야 한다', () => {
    const handleOpenChange = vi.fn();

    render(
      <Modal open onOpenChange={handleOpenChange} title="설정" showCloseButton>
        <p>알림 설정을 변경합니다.</p>
      </Modal>,
    );

    fireEvent.click(screen.getByRole('button', { name: '모달 닫기' }));

    expect(handleOpenChange).toHaveBeenCalledWith(false);
  });

  it('showCloseButton이 false이면 닫기 버튼을 렌더링하지 않아야 한다', () => {
    render(
      <Modal open title="진행 중" showCloseButton={false}>
        <p>잠시만 기다려 주세요.</p>
      </Modal>,
    );

    expect(screen.queryByRole('button', { name: '모달 닫기' })).not.toBeInTheDocument();
  });

  it.each(['sm', 'md', 'lg'] as const)('%s size를 지원해야 한다', (size) => {
    render(
      <Modal open title={`${size} 모달`} size={size}>
        <p>{size} 크기 본문입니다.</p>
      </Modal>,
    );

    expect(screen.getByRole('dialog', { name: `${size} 모달` })).toHaveAttribute('data-size', size);
  });
});
