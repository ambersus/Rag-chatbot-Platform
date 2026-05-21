import ollama

response = ollama.chat(
    model='mistral',
    messages=[
        {
            'role': 'user',
            'content': 'What is RAG?'
        }
    ]
)

print(response['message']['content'])