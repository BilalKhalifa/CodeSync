import './App.css'
import { useMemo, useState, useEffect} from 'react';
import { Editor } from '@monaco-editor/react';
import {MonacoBinding} from 'y-monaco'
import * as Y from "yjs"
import {SocketIOProvider} from 'y-socket.io'

const App = () => {

  const [editor, setEditor] = useState(null)
  const [username,setUsername] = useState(()=>{
    return new URLSearchParams(window.location.search).get('username') || ''
  })
  const [users, setUsers] = useState([])


  const ydoc = useMemo(()=> new Y.Doc(),[])
  const yText = useMemo(()=> ydoc.getText('monaco'),[ydoc])

  useEffect(()=>{
    if(username && editor){
    
    const provider = new SocketIOProvider('http://localhost:3000','monaco',ydoc,{
      autoConnect: true
    })

    provider.awareness.setLocalStateField('user',{ username })

    const updateUsers = () => {
      const states = Array.from(provider.awareness.getStates().values())
      const activeUsers = states
        .filter(state => state && state.user && state.user.username)
        .map(state => state.user)
      setUsers(activeUsers)
    }

    provider.awareness.on('change', updateUsers)
    updateUsers()

    function handleBeforeUnload(){
      provider.awareness.setLocalStateField('user', null)
    }

    window.addEventListener('beforeunload', handleBeforeUnload)

    const monacoBinding = new MonacoBinding(
      yText,
      editor.getModel(),
      new Set([editor]),
      provider.awareness
    )
    
    return () =>{
      monacoBinding.destroy()
      provider.disconnect()
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }

    }
  },[
    editor,
    username,
    ydoc,
    yText
  ])

  const handleMount = (editor)=>{

    setEditor(editor)

  }

  const handleJoin = (e) => {
    e.preventDefault()
    setUsername(e.target.username.value)
    window.history.pushState({},'',"?username=" + e.target.username.value)
  }

  if(!username){
    return(
      <main className='bg-gray-950 w-full h-screen text-white flex gap-4 p-4 items-center justify-center'>
        <form onSubmit={handleJoin}  className='flex flex-col gap-4'>
          <input 
            type='text'
            placeholder='Enter Your Username'
            className = 'p-2 rounded-lg bg-gray-800 text-white'
            name='username'
          />
          <button 
            className='p-2 rounded-lg bg-amber-50 text-gray-950 font-bold'
          >JOIN</button>
        </form>
      </main>
    )
  }
  
  return (
    <div className='bg-gray-950 w-full h-screen text-white flex gap-4 p-4'>
      <aside className='h-full w-1/4 bg-slate-900 rounded-2xl border border-slate-800 flex flex-col'>
        <h2 className='text-xl text-slate-100 font-bold p-4 border-b border-slate-800 flex items-center justify-between'>
          <span>Users</span>
          <span className='px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'>
            {users.length} Online
          </span>
        </h2>
        <ul className='mt-4 flex flex-col gap-2 px-4 overflow-y-auto flex-1 pb-4'>
          {
            users.map((u,i)=>(
              <li key={i} className='px-3 py-2.5 rounded-xl bg-slate-800/50 hover:bg-slate-800/80 border border-slate-800 flex items-center gap-3 transition-colors duration-200'>
                <div className='relative flex h-2.5 w-2.5'>
                  <span className='animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75'></span>
                  <span className='relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500'></span>
                </div>
                <span className='font-medium text-slate-200'>{u.username}</span>
              </li>
            ))
          }
        </ul>
      </aside>
      <section className='h-full w-3/4 bg-neutral-800 rounded-2xl overflow-hidden'>
        <Editor 
          height='100%'
          defaultLanguage='javascript'
          defaultValue='// some comment'
          theme='vs-dark'
          onMount={handleMount}
        />
      </section>
    </div>
  )
}

export default App