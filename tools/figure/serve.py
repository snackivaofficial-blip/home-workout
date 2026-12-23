"""Serves the site on 8099 and the figure studio (this folder plus node_modules/three) on 8098."""
import functools, http.server, os, threading

HERE = os.path.dirname(os.path.abspath(__file__))


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript'}

    def translate_path(self, path):
        return super().translate_path('/node_modules' + path if path.startswith('/three/') else path)

    def log_message(self, *args):
        pass


def server(folder, port):
    return http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Handler, directory=folder))


threading.Thread(target=server(os.path.join(HERE, '..', '..'), 8099).serve_forever, daemon=True).start()
server(HERE, 8098).serve_forever()
