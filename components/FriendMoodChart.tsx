"use client";

import React from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler,
} from "chart.js";

import { Line } from "react-chartjs-2";
import type { MoodTrendPoint } from "@/lib/api/friends";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler,
);

interface FriendMoodChartProps {
  data: MoodTrendPoint[];
}

export default function FriendMoodChart({ data }: FriendMoodChartProps) {
  const chartData = {
    labels: data.map((item) =>
      new Date(item.day).toLocaleDateString("en-US", {
        weekday: "short",
      }),
    ),

    datasets: [
      {
        label: "Mood Score",
        data: data.map((item) => Number(item.avg_score)),
        borderColor: "#177d80",
        backgroundColor: "rgba(23,125,128,.10)",
        borderWidth: 2,
        pointRadius: 3,
        pointBackgroundColor: "#177d80",
        tension: 0.4,
        fill: true,
      },
    ],
  };

  const options = {
    responsive: true,

    plugins: {
      legend: {
        display: false,
      },
    },

    scales: {
      x: { grid: { display: false }, ticks: { color: "#82908a" } },
      y: {
        min: 0,
        max: 100,
        ticks: { stepSize: 50, color: "#82908a" },
        grid: { color: "rgba(130,144,138,.2)" },
      },
    },
  };

  return <Line data={chartData} options={options} />;
}
