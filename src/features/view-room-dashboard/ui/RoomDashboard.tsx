import { Trophy, UsersRound } from 'lucide-react';

export default function RoomDashboard() {
  return (
    <div className="grid w-full gap-4">
      <section aria-label="참여자 목록" className="rounded-lg border bg-card p-4">
        <div className="mb-3 flex items-center gap-2">
          <UsersRound className="size-4 text-muted-foreground" aria-hidden="true" />
          <h2 className="text-sm font-semibold">참여자 목록</h2>
        </div>
        <div className="grid gap-2">
          <div className="h-9 rounded-md bg-muted" />
          <div className="h-9 rounded-md bg-muted/70" />
          <div className="h-9 rounded-md bg-muted/50" />
        </div>
      </section>

      <section aria-label="퀴즈 랭킹" className="rounded-lg border bg-card p-4">
        <div className="mb-3 flex items-center gap-2">
          <Trophy className="size-4 text-muted-foreground" aria-hidden="true" />
          <h2 className="text-sm font-semibold">퀴즈 랭킹</h2>
        </div>
        <div className="grid gap-2">
          <div className="h-9 rounded-md bg-muted" />
          <div className="h-9 rounded-md bg-muted/70" />
          <div className="h-9 rounded-md bg-muted/50" />
        </div>
      </section>
    </div>
  );
}
