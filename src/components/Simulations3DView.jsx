import React, { useState } from 'react';
import { Box, ArrowRight, Sparkles } from 'lucide-react';
import {
  TramCB3DSim,
  CatGo3DSim,
  StackQueue3DSim,
  DPGrid3DSim,
  BFS3DSim,
  Sorting3DSim,
} from './ThreeSimulations';

const SIM_CATALOG = [
  {
    id: 'tramcb3d',
    title: 'Trạm Cảm Biến 3D (TRAMCB)',
    tag: 'Đề HSG TP.HCM 25-26',
    desc: 'Vòm phủ sóng 3D + Nhị phân trên bán kính R kết hợp Tham lam',
    problemId: 'TRAMCB',
  },
  {
    id: 'catgo3d',
    title: 'Cắt Gỗ Laser 3D (CATGO)',
    tag: 'Nhị phân trên Đáp án',
    desc: 'Lưỡi cưa 3D di chuyển theo độ cao H — thấy ngay tính đơn điệu',
    problemId: 'CATGO',
  },
  {
    id: 'stackqueue3d',
    title: 'Stack LIFO & Queue FIFO 3D',
    tag: 'Cấu trúc dữ liệu STL',
    desc: 'Ống thủy tinh Ngăn xếp vs. Băng chuyền Hàng đợi trong không gian 3D',
    problemId: 'NGOACDUNG',
  },
  {
    id: 'dp2d3d',
    title: 'Địa hình Quy hoạch động 2D 3D',
    tag: 'Dynamic Programming',
    desc: 'Các cột 3D mọc theo bảng dp[r][c] và thắp sáng đường đi điểm cao nhất',
    problemId: 'DUONGDI',
  },
  {
    id: 'bfs3d',
    title: 'Sóng Loang BFS 3D Mê Cung',
    tag: 'Đồ thị & Queue',
    desc: 'Sóng năng lượng BFS loang theo từng tầng tìm đường đi ngắn nhất',
    problemId: 'LOANGBFS',
  },
  {
    id: 'sort3d',
    title: 'Đấu trường Cột Sắp xếp 3D',
    tag: 'Thuật toán Sắp xếp',
    desc: 'Quan sát các cột giá trị so sánh và đưa về vị trí chuẩn trong 3D',
    problemId: 'XEPPHONG',
  },
];

export default function Simulations3DView({ onOpenProblem }) {
  const [selected, setSelected] = useState('tramcb3d');
  const activeMeta = SIM_CATALOG.find((s) => s.id === selected) || SIM_CATALOG[0];

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-cyan-950 to-indigo-950 text-white p-6 shadow-md flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-400/20 border border-cyan-300/30 text-cyan-200 text-xs font-extrabold mb-2">
            <Sparkles className="w-4 h-4" /> Phòng Thí Nghiệm Mô Phỏng 3D Tương Tác (WebGL Three.js)
          </div>
          <h1 className="text-xl sm:text-2xl font-black">
            Nhìn Thấy Thuật Toán Chạy Trong Không Gian 3D — Hiểu Bản Chất Trong 30 Giây!
          </h1>
          <p className="text-cyan-100/85 text-sm mt-1.5 leading-relaxed">
            Học sinh có thể <strong>xoay 360°, phóng to/thu nhỏ, kéo thanh trượt và bấm từng bước</strong> để hiểu tận gốc cách hoạt động của Nhị phân trên đáp án (TRAMCB, CATGO), Stack/Queue, Sắp xếp, Quy hoạch động 2D và Loang BFS trước khi code C++!
          </p>
        </div>
        <button
          onClick={() => onOpenProblem(activeMeta.problemId)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm transition shadow-sm"
        >
          Code ngay bài {activeMeta.problemId} trên Themis <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {SIM_CATALOG.map((item) => {
          const active = item.id === selected;
          return (
            <button
              key={item.id}
              onClick={() => setSelected(item.id)}
              className={`text-left p-3.5 rounded-2xl border transition flex items-start gap-3 ${
                active
                  ? 'bg-indigo-600 text-white border-indigo-700 shadow-md'
                  : 'bg-white border-slate-200 text-slate-800 hover:border-indigo-300'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  active ? 'bg-white/20 text-amber-300' : 'bg-indigo-50 text-indigo-600'
                }`}
              >
                <Box className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className={`text-[11px] font-extrabold uppercase ${active ? 'text-amber-300' : 'text-indigo-600'}`}>
                  {item.tag}
                </div>
                <div className="font-extrabold text-sm leading-snug">{item.title}</div>
                <div className={`text-xs mt-0.5 line-clamp-2 ${active ? 'text-indigo-100' : 'text-slate-500'}`}>
                  {item.desc}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Full-Size 3D Simulation */}
      <div>
        {selected === 'tramcb3d' && <TramCB3DSim />}
        {selected === 'catgo3d' && <CatGo3DSim />}
        {selected === 'stackqueue3d' && <StackQueue3DSim />}
        {selected === 'dp2d3d' && <DPGrid3DSim />}
        {selected === 'bfs3d' && <BFS3DSim />}
        {selected === 'sort3d' && <Sorting3DSim />}
      </div>
    </div>
  );
}
