import { NextResponse } from 'next/server';
import { Types } from 'mongoose';
import { getSession } from '@/lib/auth';
import { connectMongoDB } from '@/lib/mongodb';
import { ActivityLog } from '@/models/ActivityLog';
import { Ormas } from '@/models/Ormas';

export async function GET(req: Request) {
  const user = await getSession();
  if (!user || user.role !== 'Administrator') {
    return NextResponse.json(
      { success: false, message: 'Akses khusus Administrator.' },
      { status: 403 },
    );
  }

  try {
    await connectMongoDB();

    const url = new URL(req.url);
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const pageSize = 20;
    const search = (url.searchParams.get('search') || '').trim();
    const filter: Record<string, unknown> = {};

    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ username: rx }, { aktivitas: rx }, { keterangan: rx }];
    }

    const [total, docs] = await Promise.all([
      ActivityLog.countDocuments(filter),
      ActivityLog.find(filter)
        .sort({ waktu: -1, _id: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .lean(),
    ]);

    const ormasIds = docs
      .map((doc) => doc.idData)
      .filter((id): id is string => Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));
    const ormas = ormasIds.length
      ? await Ormas.find({ _id: { $in: ormasIds } })
          .select('namaOrmas provinsi kabupatenKota')
          .lean()
      : [];
    const ormasById = new Map(ormas.map((ormasDoc) => [String(ormasDoc._id), ormasDoc]));

    const rows = docs.map((doc) => {
      const ormasDoc = ormasById.get(doc.idData);

      return {
        id: String(doc._id),
        username: doc.username,
        aktivitas: doc.aktivitas,
        namaOrmas: ormasDoc?.namaOrmas || '-',
        provinsi: ormasDoc?.provinsi || '-',
        kabupatenKota: ormasDoc?.kabupatenKota || '-',
        waktu: doc.waktu,
        keterangan: doc.keterangan,
      };
    });

    return NextResponse.json({
      success: true,
      data: rows,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Gagal.',
      },
      { status: 500 },
    );
  }
}
