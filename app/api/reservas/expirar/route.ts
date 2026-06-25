import { NextResponse } from "next/server"
import { expirarReservasVencidas } from "@/app/actions/mvp"

export async function POST() {
  const data = await expirarReservasVencidas()
  return NextResponse.json({ data })
}
