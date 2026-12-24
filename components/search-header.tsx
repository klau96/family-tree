"use client";

import { useEffect } from 'react';

export function SearchHeader(){

  useEffect(() => {
    console.log(`SearchHeader mounted`)
  }, [])

  return (
    <div className='flex flex-row gap-x-2 max-h-20'>
      <input className=' w-full bg-gray-50 px-2 py-1 rounded-sm border-gray-600 border-2' placeholder='Search name here'></input>
      <button className='w-20 h-full bg-amber-900 cursor-pointer rounded-full'></button>
    </div>
  )
}
