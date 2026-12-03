"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

const CoordinatePickerMap = dynamic(() => import("@/components/add-journey/coordinate-picker-map"), {
  ssr: false,
  loading: () => <Skeleton className="h-56 w-full rounded-2xl" />,
});

export default CoordinatePickerMap;
