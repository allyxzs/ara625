.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara625 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara625 demo

grafico:
	./bin/ara625 grafico assets/grafico.svg

serve:
	./bin/ara625 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara625 grafico /tmp/ara625-grafico-check.svg
	diff assets/grafico.svg /tmp/ara625-grafico-check.svg
	./bin/ara625 demo > /dev/null
	./bin/ara625 planejar exemplo/downloads-demo.json > /dev/null

clean:
	rm -rf node_modules dist
