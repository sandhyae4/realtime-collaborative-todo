import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const todoApi = createApi({
  reducerPath: "todoApi",
  baseQuery: fetchBaseQuery({
    baseUrl: "/api",
    prepareHeaders: (headers, { getState }) => {
      const token = getState().auth?.token;
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ["Board", "Task"],
  endpoints: (builder) => ({
    // Auth
    register: builder.mutation({
      query: (body) => ({ url: "/auth/register", method: "POST", body }),
    }),
    login: builder.mutation({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
    }),
    getMe: builder.query({
      query: () => "/auth/me",
    }),

    // Boards
    getBoards: builder.query({
      query: () => "/boards",
      providesTags: ["Board"],
    }),
    createBoard: builder.mutation({
      query: (body) => ({ url: "/boards", method: "POST", body }),
      invalidatesTags: ["Board"],
    }),
    getBoard: builder.query({
      query: (boardId) => `/boards/${boardId}`,
      providesTags: (r, e, id) => [{ type: "Board", id }],
    }),
    addMember: builder.mutation({
      query: ({ boardId, ...body }) => ({ url: `/boards/${boardId}/members`, method: "POST", body }),
      invalidatesTags: (r, e, { boardId }) => [{ type: "Board", id: boardId }],
    }),
    deleteBoard: builder.mutation({
      query: (boardId) => ({ url: `/boards/${boardId}`, method: "DELETE" }),
      invalidatesTags: ["Board"],
    }),

    // Tasks
    getTasks: builder.query({
      query: ({ boardId, status, priority }) => {
        const p = new URLSearchParams();
        if (status) p.set("status", status);
        if (priority) p.set("priority", priority);
        return `/boards/${boardId}/tasks?${p}`;
      },
      providesTags: (r, e, { boardId }) =>
        r
          ? [...r.tasks.map(({ _id }) => ({ type: "Task", id: _id })), { type: "Task", id: `LIST-${boardId}` }]
          : [{ type: "Task", id: `LIST-${boardId}` }],
    }),

    createTask: builder.mutation({
      query: ({ boardId, ...body }) => ({ url: `/boards/${boardId}/tasks`, method: "POST", body }),
      // Optimistic update
      async onQueryStarted({ boardId, ...body }, { dispatch, queryFulfilled, getState }) {
        const user = getState().auth?.user;
        const tempId = `temp-${Date.now()}`;
        const patch = dispatch(
          todoApi.util.updateQueryData("getTasks", { boardId }, (draft) => {
            draft.tasks.unshift({
              _id: tempId,
              title: body.title,
              description: body.description || "",
              status: "pending",
              priority: body.priority || "medium",
              board: boardId,
              createdBy: { _id: user?.id, name: user?.name || "You" },
              createdAt: new Date().toISOString(),
            });
          })
        );
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
      invalidatesTags: (r, e, { boardId }) => [{ type: "Task", id: `LIST-${boardId}` }],
    }),

    updateTask: builder.mutation({
      query: ({ boardId, taskId, ...body }) => ({ url: `/boards/${boardId}/tasks/${taskId}`, method: "PUT", body }),
      async onQueryStarted({ boardId, taskId, ...patch }, { dispatch, queryFulfilled }) {
        const optimistic = dispatch(
          todoApi.util.updateQueryData("getTasks", { boardId }, (draft) => {
            const t = draft.tasks.find((t) => t._id === taskId);
            if (t) Object.assign(t, patch);
          })
        );
        try {
          const { data } = await queryFulfilled;
          dispatch(
            todoApi.util.updateQueryData("getTasks", { boardId }, (draft) => {
              const idx = draft.tasks.findIndex((t) => t._id === taskId);
              if (idx !== -1) draft.tasks[idx] = data.task;
            })
          );
        } catch {
          optimistic.undo();
        }
      },
    }),

    deleteTask: builder.mutation({
      query: ({ boardId, taskId }) => ({ url: `/boards/${boardId}/tasks/${taskId}`, method: "DELETE" }),
      async onQueryStarted({ boardId, taskId }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          todoApi.util.updateQueryData("getTasks", { boardId }, (draft) => {
            draft.tasks = draft.tasks.filter((t) => t._id !== taskId);
          })
        );
        try { await queryFulfilled; } catch { patch.undo(); }
      },
    }),

    bulkMove: builder.mutation({
      query: ({ boardId, ...body }) => ({ url: `/boards/${boardId}/tasks/bulk-move`, method: "POST", body }),
      invalidatesTags: (r, e, { boardId }) => [{ type: "Task", id: `LIST-${boardId}` }],
    }),
  }),
});

// Sync Socket.IO events → RTK Query cache
export const syncSocketEvents = (socket, boardId, dispatch) => {
  socket.on("task:created", ({ task }) => {
    dispatch(todoApi.util.updateQueryData("getTasks", { boardId }, (draft) => {
      if (!draft.tasks.find((t) => t._id === task._id)) draft.tasks.unshift(task);
    }));
  });
  socket.on("task:updated", ({ task }) => {
    dispatch(todoApi.util.updateQueryData("getTasks", { boardId }, (draft) => {
      const i = draft.tasks.findIndex((t) => t._id === task._id);
      if (i !== -1) draft.tasks[i] = task;
    }));
  });
  socket.on("task:deleted", ({ taskId }) => {
    dispatch(todoApi.util.updateQueryData("getTasks", { boardId }, (draft) => {
      draft.tasks = draft.tasks.filter((t) => t._id !== taskId);
    }));
  });
  socket.on("tasks:bulk-moved", ({ tasks }) => {
    dispatch(todoApi.util.updateQueryData("getTasks", { boardId }, (draft) => {
      tasks.forEach((updated) => {
        const i = draft.tasks.findIndex((t) => t._id === updated._id);
        if (i !== -1) draft.tasks[i] = updated;
      });
    }));
  });
  socket.on("tasks:archived", ({ taskIds }) => {
    dispatch(todoApi.util.updateQueryData("getTasks", { boardId }, (draft) => {
      draft.tasks = draft.tasks.filter((t) => !taskIds.includes(t._id));
    }));
  });
};

export const {
  useRegisterMutation,
  useLoginMutation,
  useGetMeQuery,
  useGetBoardsQuery,
  useCreateBoardMutation,
  useGetBoardQuery,
  useAddMemberMutation,
  useDeleteBoardMutation,
  useGetTasksQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
  useBulkMoveMutation,
} = todoApi;
