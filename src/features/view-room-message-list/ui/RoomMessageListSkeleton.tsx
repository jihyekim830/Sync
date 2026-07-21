import Skeleton from '@/shared/ui/Skeleton';

export default function RoomMessageListSkeleton() {
  return (
    <div className="relative flex flex-1 min-h-0 overflow-hidden" aria-hidden="true">
      <div className="flex-1 overflow-y-auto">
        <ol className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 md:p-6">
          {/* 상대방 메시지 1 */}
          <li className="flex w-full justify-start">
            <div className="flex max-w-[82%] gap-2 sm:max-w-[72%]">
              <Skeleton className="h-10 w-10 rounded-full shrink-0" />
              <div className="grid gap-1.5 justify-items-start">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-14 w-48 rounded-lg rounded-bl-sm" />
              </div>
            </div>
          </li>

          {/* 내 메시지 1 */}
          <li className="flex w-full justify-end">
            <div className="flex max-w-[82%] gap-2 sm:max-w-[72%] flex-row-reverse">
              <div className="grid gap-1.5 justify-items-end">
                <Skeleton className="h-10 w-36 rounded-lg rounded-br-sm" />
              </div>
            </div>
          </li>

          {/* 상대방 메시지 2 */}
          <li className="flex w-full justify-start">
            <div className="flex max-w-[82%] gap-2 sm:max-w-[72%]">
              <Skeleton className="h-10 w-10 rounded-full shrink-0" />
              <div className="grid gap-1.5 justify-items-start">
                <Skeleton className="h-3 w-12" />
                <Skeleton className="h-20 w-64 rounded-lg rounded-bl-sm" />
              </div>
            </div>
          </li>

          {/* 내 메시지 2 */}
          <li className="flex w-full justify-end">
            <div className="flex max-w-[82%] gap-2 sm:max-w-[72%] flex-row-reverse">
              <div className="grid gap-1.5 justify-items-end">
                <Skeleton className="h-12 w-52 rounded-lg rounded-br-sm" />
              </div>
            </div>
          </li>

          {/* 상대방 메시지 3 */}
          <li className="flex w-full justify-start">
            <div className="flex max-w-[82%] gap-2 sm:max-w-[72%]">
              <Skeleton className="h-10 w-10 rounded-full shrink-0" />
              <div className="grid gap-1.5 justify-items-start">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-16 w-40 rounded-lg rounded-bl-sm" />
              </div>
            </div>
          </li>
        </ol>
      </div>
    </div>
  );
}
