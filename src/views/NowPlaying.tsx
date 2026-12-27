"use client";

import { Text, VStack } from "@swiftuijs/ui";

export const NowPlaying = ({
  title,
  artist,
  status,
}: {
  title: string;
  artist: string;
  status: string;
}) => {
  return (
    <VStack alignment={"center"} spacing={5}>
      <Text
        style={{
          color: "var(--sw-color-white)",
          fontSize: "var(--sw-font-size-title-2)",
          fontWeight: 600,
        }}
      >
        {title}
      </Text>
      {!(artist.length === 0) && (
        <Text
          style={{
            color: "var(--sw-color-white)",
            fontSize: "var(--sw-font-size-body)",
            opacity: 0.78,
          }}
        >
          {artist}
        </Text>
      )}
      <Text
        style={{
          color: "var(--sw-color-white)",
          fontSize: "var(--sw-font-size-footnote)",
          fontWeight: 500,
          opacity: 0.78,
        }}
      >
        {status}
      </Text>
    </VStack>
  );
};
